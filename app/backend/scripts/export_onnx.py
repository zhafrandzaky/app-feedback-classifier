"""Export ziona-zyy/indobertweet-app-feedback-ewallet to ONNX fp32 and int8.

Uses torch.onnx.export directly instead of optimum because transformers v5+
frequently introduces breaking changes with optimum exporters, whereas
torch.onnx.export gives direct control over opset 17, input/output tensor
names, dynamic batch/sequence axes, and single-file output.

Dynamic quantization defaults to QInt8 with per_channel=True,
reduce_range=True (7-bit range [-64, 64] to prevent 16-bit VPMADDUBSW
overflow saturation on non-VNNI x86-64 CPUs), and excludes the 12 BERT FFN
down-projection MatMul nodes (/output/dense/ without /attention/) to avoid
post-GELU activation outlier degradation while shrinking the model from
~422 MiB to ~188 MiB for Render Free (512 MB RAM).
"""

from __future__ import annotations

import argparse
import inspect
import shutil
from pathlib import Path

import onnx
import torch
from huggingface_hub import hf_hub_download
from onnxruntime.quantization import QuantType, quantize_dynamic
from torch import nn
from transformers import AutoModelForSequenceClassification, AutoTokenizer

MODEL_ID = 'ziona-zyy/indobertweet-app-feedback-ewallet'
MAX_LEN = 128
OPSET_VERSION = 17
OFFICIAL_LABELS = [
    'Permintaan Fitur',
    'Bug Aplikasi',
    'Desain Antarmuka',
    'Performa Aplikasi',
    'Keamanan Aplikasi',
]
COPY_FILES = ('tokenizer.json', 'model_config.json', 'config.json')


class LogitsWrapper(nn.Module):
    """Wrap sequence classification model to return raw logits tensor."""

    def __init__(self, model: nn.Module) -> None:
        super().__init__()
        self.model = model

    def forward(
        self,
        input_ids: torch.Tensor,
        attention_mask: torch.Tensor,
        token_type_ids: torch.Tensor,
    ) -> torch.Tensor:
        outputs = self.model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            token_type_ids=token_type_ids,
        )
        return outputs.logits


def get_repo_root() -> Path:
    """Return repository root directory."""
    return Path(__file__).resolve().parents[3]


def copy_hub_metadata(model_id: str, output_dir: Path) -> None:
    """Download and copy tokenizer and config files from Hugging Face Hub."""
    for filename in COPY_FILES:
        cached_path = hf_hub_download(repo_id=model_id, filename=filename)
        shutil.copy2(cached_path, output_dir / filename)


def validate_labels(model: AutoModelForSequenceClassification) -> None:
    """Verify id2label matches the five official project labels."""
    id2label = model.config.id2label
    loaded_labels = [
        id2label[i] if i in id2label else id2label[str(i)]
        for i in range(len(OFFICIAL_LABELS))
    ]
    if loaded_labels != OFFICIAL_LABELS:
        raise ValueError(
            f'Label mismatch: expected {OFFICIAL_LABELS}, got {loaded_labels}'
        )


def export_fp32(
    model: AutoModelForSequenceClassification,
    fp32_path: Path,
) -> None:
    """Export PyTorch sequence classifier to ONNX fp32 with dynamic axes."""
    wrapper = LogitsWrapper(model).eval()
    dummy_ids = torch.ones((2, 16), dtype=torch.long)
    dummy_mask = torch.ones((2, 16), dtype=torch.long)
    dummy_types = torch.zeros((2, 16), dtype=torch.long)

    export_kwargs: dict[str, object] = {
        'input_names': ['input_ids', 'attention_mask', 'token_type_ids'],
        'output_names': ['logits'],
        'dynamic_axes': {
            'input_ids': {0: 'batch_size', 1: 'sequence_length'},
            'attention_mask': {0: 'batch_size', 1: 'sequence_length'},
            'token_type_ids': {0: 'batch_size', 1: 'sequence_length'},
            'logits': {0: 'batch_size'},
        },
        'opset_version': OPSET_VERSION,
        'do_constant_folding': True,
    }
    if 'dynamo' in inspect.signature(torch.onnx.export).parameters:
        export_kwargs['dynamo'] = False

    with torch.no_grad():
        torch.onnx.export(
            wrapper,
            (dummy_ids, dummy_mask, dummy_types),
            str(fp32_path),
            **export_kwargs,
        )

    onnx.checker.check_model(str(fp32_path))


def find_ffn_output_matmuls(fp32_path: Path) -> list[str]:
    """Return MatMul node names for BERT FFN down-projection (/output/dense/)."""
    model = onnx.load(str(fp32_path), load_external_data=False)
    return [
        node.name
        for node in model.graph.node
        if node.op_type == 'MatMul'
        and '/output/dense/' in node.name
        and '/attention/' not in node.name
    ]


def quantize_int8(
    fp32_path: Path,
    int8_path: Path,
    per_channel: bool = True,
    reduce_range: bool = True,
    nodes_to_exclude: list[str] | None = None,
) -> None:
    """Apply dynamic QInt8 quantization to ONNX fp32 model."""
    quantize_dynamic(
        model_input=str(fp32_path),
        model_output=str(int8_path),
        weight_type=QuantType.QInt8,
        per_channel=per_channel,
        reduce_range=reduce_range,
        nodes_to_exclude=nodes_to_exclude or None,
    )


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments."""
    default_out = get_repo_root() / 'export' / 'onnx'
    parser = argparse.ArgumentParser(
        description='Export IndoBERTweet classifier to ONNX fp32 and int8.'
    )
    parser.add_argument(
        '--output-dir',
        type=Path,
        default=default_out,
        help=f'Destination folder (default: {default_out})',
    )
    parser.add_argument(
        '--no-per-channel',
        action='store_false',
        dest='per_channel',
        help='Disable per-channel dynamic quantization (enabled by default).',
    )
    parser.add_argument(
        '--no-reduce-range',
        action='store_false',
        dest='reduce_range',
        help='Disable 7-bit reduce_range quantization (enabled by default).',
    )
    parser.add_argument(
        '--quantize-ffn-output',
        action='store_false',
        dest='exclude_ffn_output',
        help='Also quantize FFN output/dense MatMul nodes (excluded by default).',
    )
    parser.add_argument(
        '--exclude-nodes',
        nargs='*',
        default=None,
        help='Additional ONNX node names to exclude from quantization.',
    )
    parser.set_defaults(
        per_channel=True,
        reduce_range=True,
        exclude_ffn_output=True,
    )
    return parser.parse_args()


def main() -> None:
    """Run ONNX fp32 export, validation, and int8 dynamic quantization."""
    args = parse_args()
    output_dir: Path = args.output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f'Downloading model and tokenizer from {MODEL_ID}...')
    AutoTokenizer.from_pretrained(MODEL_ID)
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_ID,
        attn_implementation='eager',
    )
    model.eval()
    validate_labels(model)
    copy_hub_metadata(MODEL_ID, output_dir)

    fp32_path = output_dir / 'model.onnx'
    int8_path = output_dir / 'model_quantized.onnx'

    print(f'Exporting ONNX fp32 (opset {OPSET_VERSION}) to {fp32_path}...')
    export_fp32(model, fp32_path)

    excluded: list[str] = []
    if args.exclude_ffn_output:
        excluded.extend(find_ffn_output_matmuls(fp32_path))
    if args.exclude_nodes:
        excluded.extend(args.exclude_nodes)
    excluded = list(dict.fromkeys(excluded))

    print(
        f'Quantizing to int8 (per_channel={args.per_channel}, '
        f'reduce_range={args.reduce_range}, '
        f'excluded_nodes={len(excluded)}) at {int8_path}...'
    )
    quantize_int8(
        fp32_path,
        int8_path,
        per_channel=args.per_channel,
        reduce_range=args.reduce_range,
        nodes_to_exclude=excluded,
    )

    print('\nExported artifacts:')
    for path in sorted(output_dir.iterdir()):
        size_mb = path.stat().st_size / (1024 * 1024)
        print(f'  {path.name:<24} {size_mb:8.2f} MB')


if __name__ == '__main__':
    main()

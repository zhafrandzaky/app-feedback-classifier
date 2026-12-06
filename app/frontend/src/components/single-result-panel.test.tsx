import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SingleResultPanel } from "@/components/single-result-panel";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { PredictResponse } from "@/lib/api-types";

function renderPanel(result: PredictResponse) {
  return render(
    <TooltipProvider>
      <SingleResultPanel
        result={result}
        loading={false}
        waitingForServer={false}
        errorMessage={null}
      />
    </TooltipProvider>
  );
}

describe("SingleResultPanel", () => {
  it("renders confidence with % sign and accessible aria-label in words", () => {
    renderPanel({
      text: "Aplikasi lemot saat buka halaman mutasi dan tombolnya kecil",
      clean_text: "aplikasi lemot saat buka halaman mutasi dan tombolnya kecil",
      label: "Performa Aplikasi",
      confidence: 0.9132,
      probabilities: [
        { label: "Permintaan Fitur", probability: 0.01 },
        { label: "Bug Aplikasi", probability: 0.03 },
        { label: "Desain Antarmuka", probability: 0.0368 },
        { label: "Performa Aplikasi", probability: 0.9132 },
        { label: "Keamanan Aplikasi", probability: 0.01 },
      ],
      second_label: null,
      low_confidence: false,
      truncated: false,
      elapsed_ms: 28.4,
    });

    const confidenceEl = screen.getByLabelText("Tingkat keyakinan 91,3 persen");
    expect(confidenceEl).toHaveTextContent("91,3%");
    expect(screen.queryByText(/Juga terkait:/i)).not.toBeInTheDocument();
  });

  it("renders second label percentage with % sign when second_label is present", () => {
    renderPanel({
      text: "Aplikasi sering force close dan loadingnya sangat lambat",
      clean_text: "aplikasi sering force close dan loadingnya sangat lambat",
      label: "Bug Aplikasi",
      confidence: 0.614,
      probabilities: [
        { label: "Permintaan Fitur", probability: 0.01 },
        { label: "Bug Aplikasi", probability: 0.614 },
        { label: "Desain Antarmuka", probability: 0.02 },
        { label: "Performa Aplikasi", probability: 0.341 },
        { label: "Keamanan Aplikasi", probability: 0.015 },
      ],
      second_label: {
        label: "Performa Aplikasi",
        probability: 0.341,
      },
      low_confidence: false,
      truncated: false,
      elapsed_ms: 31.2,
    });

    const secondLabelSpan = screen.getByLabelText(
      "Juga terkait Performa Aplikasi 34,1 persen"
    );
    expect(secondLabelSpan).toHaveTextContent("Juga terkait: Performa Aplikasi 34,1%");
  });
});

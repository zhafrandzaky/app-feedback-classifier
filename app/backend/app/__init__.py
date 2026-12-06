"""Flask application factory for the app feedback classifier backend."""

from __future__ import annotations

import logging
import re

from flask import Flask
from flask_cors import CORS
from werkzeug.exceptions import BadRequest, HTTPException

from app.config import AppConfig, load_config
from app.model import Classifier
from app.routes import api_bp, error_response


def create_app(
    config: AppConfig | None = None,
    classifier: Classifier | None = None,
) -> Flask:
    """Create and configure Flask app, CORS, JSON error handlers, and ONNX model."""
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s %(levelname)s %(name)s: %(message)s',
    )

    resolved_config = config or load_config()
    resolved_classifier = classifier or Classifier(resolved_config)
    if classifier is None:
        resolved_classifier.load()

    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.json.sort_keys = False
    app.extensions['feedback_api'] = {
        'config': resolved_config,
        'classifier': resolved_classifier,
    }

    origins: list[str | re.Pattern[str]] = list(resolved_config.allowed_origins)
    if resolved_config.allowed_origin_regex:
        origins.append(re.compile(resolved_config.allowed_origin_regex))

    CORS(
        app,
        origins=origins,
        methods=['GET', 'POST'],
        allow_headers=['Content-Type'],
    )

    app.register_blueprint(api_bp)
    _register_error_handlers(app)
    return app


def _register_error_handlers(app: Flask) -> None:
    """Register JSON error responses for standard HTTP errors."""

    @app.errorhandler(BadRequest)
    def handle_bad_request(_exc: BadRequest):
        return error_response(
            'INVALID_JSON',
            'Format permintaan JSON tidak valid.',
            400,
        )

    @app.errorhandler(404)
    def handle_not_found(_exc: HTTPException):
        return error_response(
            'NOT_FOUND',
            'Endpoint tidak ditemukan.',
            404,
        )

    @app.errorhandler(405)
    def handle_method_not_allowed(_exc: HTTPException):
        return error_response(
            'METHOD_NOT_ALLOWED',
            'Metode HTTP tidak diizinkan untuk endpoint ini.',
            405,
        )

    @app.errorhandler(413)
    def handle_payload_too_large(_exc: HTTPException):
        return error_response(
            'TEXT_TOO_LONG',
            'Ukuran permintaan melebihi batas yang diizinkan.',
            413,
        )

    @app.errorhandler(Exception)
    def handle_unexpected_error(exc: Exception):
        if isinstance(exc, HTTPException):
            return error_response('HTTP_ERROR', str(exc.description), exc.code or 500)
        app.logger.exception('Unexpected internal error')
        return error_response(
            'INTERNAL_ERROR',
            'Terjadi kesalahan internal pada server.',
            500,
        )

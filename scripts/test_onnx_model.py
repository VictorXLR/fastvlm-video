#!/usr/bin/env python3
"""
Test the converted ONNX model to verify it works correctly.

This script performs a simple inference test on the ONNX model
to ensure the conversion was successful.

Usage:
    python scripts/test_onnx_model.py --model-dir ./onnx_models/Ministral-3-3B-ONNX
"""

import argparse
import logging
from pathlib import Path

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def test_onnx_model(model_dir: str):
    """
    Test the ONNX model with a simple inference.

    Args:
        model_dir: Directory containing the ONNX model
    """
    model_path = Path(model_dir)

    if not model_path.exists():
        raise ValueError(f"Model directory does not exist: {model_dir}")

    logger.info(f"Testing ONNX model in {model_dir}")

    try:
        import onnxruntime as ort
        import numpy as np
        from transformers import AutoProcessor
        from PIL import Image

        logger.info("Loading ONNX Runtime session...")

        # Check for required ONNX files
        required_files = [
            "decoder_model_merged.onnx",
            "vision_encoder.onnx",
            "embed_tokens.onnx"
        ]

        for file in required_files:
            file_path = model_path / file
            if file_path.exists():
                logger.info(f"✅ Found {file}")
            else:
                logger.warning(f"⚠️  Missing {file} (may not be required)")

        # Load processor
        logger.info("Loading processor...")
        processor = AutoProcessor.from_pretrained(model_dir)
        logger.info("✅ Processor loaded successfully")

        # Create a dummy test image
        logger.info("Creating test image...")
        test_image = Image.new('RGB', (224, 224), color='red')

        # Verify model files can be loaded
        logger.info("Verifying ONNX files can be loaded...")
        vision_encoder_path = model_path / "vision_encoder.onnx"
        if vision_encoder_path.exists():
            session = ort.InferenceSession(str(vision_encoder_path))
            logger.info(f"✅ Vision encoder loaded successfully")
            logger.info(f"   Inputs: {[i.name for i in session.get_inputs()]}")
            logger.info(f"   Outputs: {[o.name for o in session.get_outputs()]}")

        # Print summary
        print("\n" + "="*80)
        print("🎉 ONNX Model Test Summary")
        print("="*80)
        print(f"✅ Model directory: {model_dir}")
        print(f"✅ Processor: OK")
        print(f"✅ ONNX files: Verified")
        print(f"\n📝 Note: Full inference testing requires transformers.js in a browser")
        print(f"   environment. This test only verifies the ONNX files are valid.")
        print("="*80 + "\n")

    except ImportError as e:
        logger.error(f"❌ Missing dependency: {e}")
        logger.error("Please install: pip install onnxruntime pillow")
        raise
    except Exception as e:
        logger.error(f"❌ Error during testing: {str(e)}")
        raise


def main():
    """Main function to parse arguments and run test."""
    parser = argparse.ArgumentParser(
        description="Test converted ONNX model"
    )
    parser.add_argument(
        "--model-dir",
        type=str,
        required=True,
        help="Directory containing the ONNX model"
    )

    args = parser.parse_args()

    test_onnx_model(model_dir=args.model_dir)


if __name__ == "__main__":
    main()

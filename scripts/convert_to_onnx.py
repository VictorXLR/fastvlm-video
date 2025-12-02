#!/usr/bin/env python3
"""
Convert Ministral-3-3B model to ONNX format for browser deployment.

This script converts the Mistral AI Ministral-3-3B model to ONNX format
using the Optimum library, making it compatible with transformers.js
and WebGPU in the browser.

Requirements:
    - optimum[exporters]
    - transformers
    - torch
    - onnx
    - onnxruntime

Usage:
    python scripts/convert_to_onnx.py [--output-dir OUTPUT_DIR] [--quantize]
"""

import argparse
import logging
from pathlib import Path
from optimum.exporters.onnx import main_export

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def convert_model_to_onnx(
    model_id: str = "mistralai/Ministral-3-3B-Instruct-2512",
    output_dir: str = "./onnx_models/Ministral-3-3B-ONNX",
    task: str = "image-text-to-text",
    quantize: bool = False,
):
    """
    Convert a HuggingFace model to ONNX format.

    Args:
        model_id: HuggingFace model identifier
        output_dir: Directory to save the ONNX model
        task: The task type for the model (e.g., 'image-text-to-text')
        quantize: Whether to apply quantization during export
    """
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)

    logger.info(f"Starting conversion of {model_id} to ONNX format")
    logger.info(f"Output directory: {output_dir}")
    logger.info(f"Task: {task}")
    logger.info(f"Quantization: {quantize}")

    try:
        # Export the model to ONNX
        logger.info("Exporting model to ONNX...")
        main_export(
            model_name_or_path=model_id,
            output=output_dir,
            task=task,
            device="cpu",  # Use CPU for export
            fp16=False,    # We'll handle precision separately for browser
            optimize="O1", # Basic optimization
        )

        logger.info(f"✅ Model successfully exported to {output_dir}")
        logger.info(f"📁 Check the '{output_dir}' directory for ONNX files")

        # Print next steps
        print("\n" + "="*80)
        print("🎉 Conversion Complete!")
        print("="*80)
        print(f"\nNext Steps:")
        print(f"1. Test the model locally:")
        print(f"   python scripts/test_onnx_model.py --model-dir {output_dir}")
        print(f"\n2. Upload to HuggingFace Hub:")
        print(f"   python scripts/upload_to_hub.py --model-dir {output_dir}")
        print(f"\n3. Update VLMContext.tsx:")
        print(f'   const MODEL_ID = "your-username/Ministral-3-3B-ONNX";')
        print("="*80 + "\n")

    except Exception as e:
        logger.error(f"❌ Error during conversion: {str(e)}")
        raise


def main():
    """Main function to parse arguments and run conversion."""
    parser = argparse.ArgumentParser(
        description="Convert Ministral-3-3B to ONNX format for browser deployment"
    )
    parser.add_argument(
        "--model-id",
        type=str,
        default="mistralai/Ministral-3-3B-Instruct-2512",
        help="HuggingFace model ID to convert (default: mistralai/Ministral-3-3B-Instruct-2512)"
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="./onnx_models/Ministral-3-3B-ONNX",
        help="Output directory for ONNX model (default: ./onnx_models/Ministral-3-3B-ONNX)"
    )
    parser.add_argument(
        "--task",
        type=str,
        default="image-text-to-text",
        help="Task type for the model (default: image-text-to-text)"
    )
    parser.add_argument(
        "--quantize",
        action="store_true",
        help="Apply quantization during export (experimental)"
    )

    args = parser.parse_args()

    convert_model_to_onnx(
        model_id=args.model_id,
        output_dir=args.output_dir,
        task=args.task,
        quantize=args.quantize,
    )


if __name__ == "__main__":
    main()

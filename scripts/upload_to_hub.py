#!/usr/bin/env python3
"""
Upload ONNX model to HuggingFace Hub.

This script uploads the converted ONNX model to your HuggingFace account,
making it accessible for use in the browser with transformers.js.

Requirements:
    - huggingface_hub

Usage:
    # Login first
    huggingface-cli login

    # Then upload
    python scripts/upload_to_hub.py --model-dir ./onnx_models/Ministral-3-3B-ONNX --repo-id your-username/Ministral-3-3B-ONNX
"""

import argparse
import logging
from pathlib import Path
from huggingface_hub import HfApi, create_repo

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def upload_model_to_hub(
    model_dir: str,
    repo_id: str,
    private: bool = False,
    commit_message: str = "Upload Ministral-3-3B ONNX model",
):
    """
    Upload ONNX model to HuggingFace Hub.

    Args:
        model_dir: Local directory containing the ONNX model
        repo_id: Repository ID on HuggingFace Hub (e.g., 'username/model-name')
        private: Whether to create a private repository
        commit_message: Commit message for the upload
    """
    model_path = Path(model_dir)

    if not model_path.exists():
        raise ValueError(f"Model directory does not exist: {model_dir}")

    logger.info(f"Uploading model from {model_dir} to {repo_id}")

    api = HfApi()

    try:
        # Create repository if it doesn't exist
        logger.info(f"Creating repository: {repo_id}")
        create_repo(
            repo_id=repo_id,
            repo_type="model",
            private=private,
            exist_ok=True,
        )
        logger.info(f"✅ Repository created/verified: {repo_id}")

        # Upload the entire folder
        logger.info("Uploading model files...")
        api.upload_folder(
            folder_path=model_dir,
            repo_id=repo_id,
            repo_type="model",
            commit_message=commit_message,
        )

        logger.info(f"✅ Model successfully uploaded to https://huggingface.co/{repo_id}")

        # Print next steps
        print("\n" + "="*80)
        print("🎉 Upload Complete!")
        print("="*80)
        print(f"\n📦 Model URL: https://huggingface.co/{repo_id}")
        print(f"\nNext Steps:")
        print(f"1. Test your model in the browser by updating VLMContext.tsx:")
        print(f'   const MODEL_ID = "{repo_id}";')
        print(f"\n2. Verify the upload at: https://huggingface.co/{repo_id}")
        print(f"\n3. (Optional) Add a model card with usage instructions")
        print("="*80 + "\n")

    except Exception as e:
        logger.error(f"❌ Error during upload: {str(e)}")
        raise


def main():
    """Main function to parse arguments and run upload."""
    parser = argparse.ArgumentParser(
        description="Upload ONNX model to HuggingFace Hub"
    )
    parser.add_argument(
        "--model-dir",
        type=str,
        required=True,
        help="Local directory containing the ONNX model"
    )
    parser.add_argument(
        "--repo-id",
        type=str,
        required=True,
        help="Repository ID on HuggingFace Hub (e.g., 'username/Ministral-3-3B-ONNX')"
    )
    parser.add_argument(
        "--private",
        action="store_true",
        help="Create a private repository"
    )
    parser.add_argument(
        "--commit-message",
        type=str,
        default="Upload Ministral-3-3B ONNX model for browser deployment",
        help="Commit message for the upload"
    )

    args = parser.parse_args()

    # Verify user is logged in
    try:
        api = HfApi()
        user = api.whoami()
        logger.info(f"Logged in as: {user['name']}")
    except Exception as e:
        logger.error("❌ Not logged in to HuggingFace Hub")
        logger.error("Please run: huggingface-cli login")
        return

    upload_model_to_hub(
        model_dir=args.model_dir,
        repo_id=args.repo_id,
        private=args.private,
        commit_message=args.commit_message,
    )


if __name__ == "__main__":
    main()

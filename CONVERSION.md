# Converting Ministral 3B to ONNX for Browser Deployment

This guide explains how to convert the Mistral AI Ministral-3-3B model to ONNX format and upload it to HuggingFace Hub for use with this browser-based application.

## Why ONNX Conversion?

The Ministral-3-3B model is available on HuggingFace in PyTorch format, but this application uses **transformers.js** which requires **ONNX format** to run models in the browser with WebGPU. ONNX (Open Neural Network Exchange) is an open standard for representing machine learning models that enables interoperability between different frameworks.

## Prerequisites

### System Requirements
- Python 3.9 or higher
- At least 16GB RAM (32GB recommended for conversion)
- 50GB free disk space
- HuggingFace account (for uploading)

### Install Python Dependencies

```bash
# Navigate to the scripts directory
cd scripts

# Install required packages
pip install -r requirements.txt

# Or using conda
conda create -n onnx-conversion python=3.10
conda activate onnx-conversion
pip install -r requirements.txt
```

## Step 1: Convert Model to ONNX

Run the conversion script to export Ministral-3-3B to ONNX format:

```bash
# Basic conversion (recommended)
python scripts/convert_to_onnx.py

# Or with custom options
python scripts/convert_to_onnx.py \
  --model-id mistralai/Ministral-3-3B-Instruct-2512 \
  --output-dir ./onnx_models/Ministral-3-3B-ONNX \
  --task image-text-to-text
```

### Conversion Options

- `--model-id`: HuggingFace model ID to convert (default: `mistralai/Ministral-3-3B-Instruct-2512`)
- `--output-dir`: Output directory for ONNX files (default: `./onnx_models/Ministral-3-3B-ONNX`)
- `--task`: Task type (default: `image-text-to-text`)
- `--quantize`: Enable quantization (experimental, may reduce model size)

### What Happens During Conversion?

The script will:
1. Download the Ministral-3-3B model from HuggingFace
2. Convert each component to ONNX format:
   - Vision encoder
   - Text embeddings
   - Decoder model
3. Optimize the ONNX graphs for inference
4. Save all files to the output directory

**Expected Output:**
```
onnx_models/Ministral-3-3B-ONNX/
├── config.json
├── preprocessor_config.json
├── tokenizer.json
├── tokenizer_config.json
├── embed_tokens.onnx
├── vision_encoder.onnx
├── decoder_model_merged.onnx
└── (additional ONNX files and configs)
```

**Note:** This process can take 30-60 minutes depending on your hardware.

## Step 2: Test the ONNX Model (Optional but Recommended)

Before uploading, verify the conversion worked correctly:

```bash
# Test the converted model
python scripts/test_onnx_model.py --model-dir ./onnx_models/Ministral-3-3B-ONNX
```

This will run a simple inference test to ensure the model works properly.

## Step 3: Upload to HuggingFace Hub

### Login to HuggingFace

First, authenticate with HuggingFace:

```bash
huggingface-cli login
```

You'll be prompted to enter your HuggingFace access token. You can create one at: https://huggingface.co/settings/tokens

### Upload the Model

```bash
# Upload to your HuggingFace account
python scripts/upload_to_hub.py \
  --model-dir ./onnx_models/Ministral-3-3B-ONNX \
  --repo-id your-username/Ministral-3-3B-ONNX
```

### Upload Options

- `--model-dir`: Local directory containing the ONNX model (required)
- `--repo-id`: Your HuggingFace repository ID (required, format: `username/model-name`)
- `--private`: Create a private repository (optional)
- `--commit-message`: Custom commit message (optional)

### Examples

```bash
# Public repository
python scripts/upload_to_hub.py \
  --model-dir ./onnx_models/Ministral-3-3B-ONNX \
  --repo-id johndoe/Ministral-3-3B-ONNX

# Private repository
python scripts/upload_to_hub.py \
  --model-dir ./onnx_models/Ministral-3-3B-ONNX \
  --repo-id johndoe/Ministral-3-3B-ONNX \
  --private
```

After successful upload, your model will be available at:
`https://huggingface.co/your-username/Ministral-3-3B-ONNX`

## Step 4: Update the Application

Edit `src/context/VLMContext.tsx` and update the MODEL_ID:

```typescript
// Change this line (around line 8)
const MODEL_ID = "onnx-community/FastVLM-0.5B-ONNX";

// To your uploaded model
const MODEL_ID = "your-username/Ministral-3-3B-ONNX";
```

### Optional: Adjust Quantization Settings

Ministral 3B is larger than FastVLM (3B vs 0.5B parameters), so you may want to adjust the quantization for optimal browser performance:

```typescript
modelRef.current = await AutoModelForImageTextToText.from_pretrained(MODEL_ID, {
  dtype: {
    embed_tokens: "fp16",      // Keep as fp16 for quality
    vision_encoder: "q4",       // Q4 quantization for vision encoder
    decoder_model_merged: "q4", // Q4 quantization for decoder
  },
  device: "webgpu",
});
```

For faster loading but potentially lower quality, you can increase quantization:
```typescript
dtype: {
  embed_tokens: "q4",         // More aggressive quantization
  vision_encoder: "q4f16",    // Mixed precision
  decoder_model_merged: "q4",
}
```

## Step 5: Test in the Browser

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open your browser to `http://localhost:5173`

3. The app will download your ONNX model from HuggingFace (this only happens once, then it's cached)

4. Test the model with webcam or video upload

## Troubleshooting

### Conversion Fails with Memory Error

**Solution:** Use a machine with more RAM (32GB+) or try converting with quantization:
```bash
python scripts/convert_to_onnx.py --quantize
```

### Model Too Large for Browser

**Issue:** Ministral 3B (~6GB) may be too large for some browsers/devices.

**Solution:**
1. Use more aggressive quantization (q4 or q8)
2. Consider using a smaller model variant
3. Ensure users have sufficient device memory

### Upload Fails with Authentication Error

**Solution:**
```bash
# Re-login to HuggingFace
huggingface-cli login

# Make sure you're using a write-enabled token
```

### Model Loads but Inference is Slow

**Solution:**
1. Verify WebGPU is enabled in your browser
2. Check that quantization is applied
3. Consider reducing max_new_tokens in VLMContext.tsx

### TypeError During Conversion

**Issue:** Some model architectures may not be fully supported by Optimum exporters.

**Solution:**
1. Update optimum: `pip install --upgrade optimum[exporters]`
2. Check Optimum documentation for Mistral model support
3. Try using the base model instead of instruct variant

## Alternative: Use Pre-converted Model

If someone has already converted and uploaded Ministral-3-3B-ONNX to the onnx-community:

```typescript
// Simply update the MODEL_ID
const MODEL_ID = "onnx-community/Ministral-3-3B-ONNX";
```

Check here for available models: https://huggingface.co/onnx-community

## Performance Expectations

| Model | Size | Parameters | Load Time* | Inference Speed* |
|-------|------|------------|------------|------------------|
| FastVLM-0.5B | ~1GB | 500M | 10-30s | ~2s/frame |
| Ministral-3B (fp16) | ~6GB | 3B | 60-120s | ~5-8s/frame |
| Ministral-3B (q4) | ~2GB | 3B | 30-60s | ~3-5s/frame |

*Times vary based on network speed and hardware

## Benefits of Ministral 3B

Compared to FastVLM-0.5B, Ministral 3B offers:

✅ **Better Vision Understanding**: Native vision encoder with 3B parameters
✅ **Improved Accuracy**: State-of-the-art performance on vision-language tasks
✅ **Multilingual Support**: 40+ languages including English, French, Spanish, German, Chinese, Japanese
✅ **Longer Context**: 128k-256k token context window vs 32k
✅ **Apache 2.0 License**: Fully open source for commercial use

## Contributing

If you successfully convert and test Ministral-3-3B, consider:
1. Sharing your ONNX model on HuggingFace
2. Documenting any issues or optimizations you discovered
3. Submitting a PR with improvements to these scripts

## Resources

- [Ministral 3 Official Announcement](https://mistral.ai/news/mistral-3)
- [Mistral AI on HuggingFace](https://huggingface.co/mistralai)
- [Transformers.js Documentation](https://huggingface.co/docs/transformers.js)
- [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/)
- [Optimum Documentation](https://huggingface.co/docs/optimum/index)
- [WebGPU Status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status)

## License

The conversion scripts are provided as-is. The Ministral-3-3B model is licensed under Apache 2.0 by Mistral AI.

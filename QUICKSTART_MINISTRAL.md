# Quick Start: Adding Ministral 3B Support

This is a streamlined guide to get Ministral 3B running in your browser application. For detailed explanations, see [CONVERSION.md](./CONVERSION.md).

## TL;DR

```bash
# 1. Install Python dependencies
pip install -r scripts/requirements.txt

# 2. Convert model to ONNX (~30-60 minutes)
python scripts/convert_to_onnx.py

# 3. Login to HuggingFace
huggingface-cli login

# 4. Upload to HuggingFace
python scripts/upload_to_hub.py \
  --model-dir ./onnx_models/Ministral-3-3B-ONNX \
  --repo-id YOUR_USERNAME/Ministral-3-3B-ONNX

# 5. Update VLMContext.tsx
# Change MODEL_ID to "YOUR_USERNAME/Ministral-3-3B-ONNX"

# 6. Run the app
npm run dev
```

## Prerequisites Checklist

- [ ] Python 3.9+ installed
- [ ] 16GB+ RAM (32GB recommended)
- [ ] 50GB free disk space
- [ ] HuggingFace account created
- [ ] Node.js 18+ installed
- [ ] Browser with WebGPU support (Chrome 113+)

## Detailed Steps

### 1. Set Up Python Environment

```bash
# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
cd /path/to/fastvlm-video
pip install -r scripts/requirements.txt
```

### 2. Convert Ministral 3B to ONNX

```bash
python scripts/convert_to_onnx.py
```

**What to expect:**
- Download time: 5-10 minutes (model is ~6GB)
- Conversion time: 30-60 minutes
- Output: `./onnx_models/Ministral-3-3B-ONNX/` directory

**Monitor progress:**
The script will show progress messages like:
```
INFO - Loading processor...
INFO - Processor loaded. Loading model...
INFO - Exporting model to ONNX...
INFO - ✅ Model successfully exported
```

### 3. Test the Conversion (Optional)

```bash
python scripts/test_onnx_model.py --model-dir ./onnx_models/Ministral-3-3B-ONNX
```

This verifies the ONNX files are valid before uploading.

### 4. Upload to HuggingFace Hub

**Login first:**
```bash
huggingface-cli login
```
Enter your token from: https://huggingface.co/settings/tokens

**Upload:**
```bash
python scripts/upload_to_hub.py \
  --model-dir ./onnx_models/Ministral-3-3B-ONNX \
  --repo-id YOUR_USERNAME/Ministral-3-3B-ONNX
```

Replace `YOUR_USERNAME` with your HuggingFace username.

**Upload time:** 10-30 minutes depending on internet speed

### 5. Update the Application

Edit `src/context/VLMContext.tsx`:

```typescript
// Line 24 - Change from:
const MODEL_ID = "onnx-community/FastVLM-0.5B-ONNX";

// To:
const MODEL_ID = "YOUR_USERNAME/Ministral-3-3B-ONNX";
```

### 6. Run the Application

```bash
# Install Node dependencies (if not already done)
npm install

# Start development server
npm run dev
```

Open http://localhost:5173 in Chrome/Edge 113+

**First load:**
- Model download: 2-5 minutes (~2-6GB depending on quantization)
- Model is cached after first load
- Initial inference may take 10-15 seconds

## Verification

✅ **Success indicators:**
1. Script shows "✅ Model successfully exported"
2. Upload shows "✅ Model successfully uploaded"
3. Browser console shows "Model loaded successfully!"
4. Captions appear when you start captioning

❌ **Common issues:**

| Issue | Solution |
|-------|----------|
| Out of memory during conversion | Use a machine with 32GB+ RAM |
| Upload fails | Check HuggingFace token has write access |
| Model doesn't load in browser | Check browser has WebGPU enabled |
| Inference is very slow | Ensure quantization is enabled (q4) |

## Expected Performance

| Metric | FastVLM-0.5B | Ministral-3B (Q4) |
|--------|--------------|-------------------|
| Model Size | ~1GB | ~2GB |
| First Load Time | 10-30s | 30-60s |
| Inference Speed | ~2s/frame | ~3-5s/frame |
| Caption Quality | Good | Excellent |
| Languages | English | 40+ languages |
| Context Length | 32k | 128k |

## What's Next?

After successfully running Ministral 3B:

1. **Test multilingual support**: Try prompts in different languages
2. **Experiment with quantization**: Try different dtype settings for speed/quality tradeoffs
3. **Share your model**: Consider making your ONNX conversion public
4. **Build features**: Add language selection, custom prompts, etc.

## Need Help?

- **Detailed docs**: See [CONVERSION.md](./CONVERSION.md)
- **Issues**: Check GitHub Issues
- **HuggingFace**: Visit https://huggingface.co/docs
- **Mistral docs**: https://docs.mistral.ai/models/ministral-3-3b-25-12

## Alternative: Use Pre-Converted Model

If someone has already converted Ministral-3-3B to ONNX:

```bash
# Check onnx-community
# https://huggingface.co/onnx-community

# If available, just update VLMContext.tsx:
const MODEL_ID = "onnx-community/Ministral-3-3B-ONNX";
```

Skip steps 1-4 and go straight to step 5!

---

**Time investment:** 1-2 hours total (mostly waiting for conversion/upload)

**Difficulty:** Intermediate (requires Python knowledge)

**Benefit:** 5-6x larger model with significantly better vision-language understanding

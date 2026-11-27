# AI Virtual Try-On (FASHN VTON 1.5 + LoRA): Integration Plan

Authority: `docs/reference/Stylinger_Literature_Review_FASHN_VTON_1_5.docx`.
Scope note: the SRS v1.3 excludes AI-based recommendation and doesn't list virtual try-on. VTON is a **separate research track**. It may be shown in the app only after a change request (OR-019), and it must never become a dependency of any SRS Must requirement.

## 1. Status ledger (evidence-based)

| Stage | Status | Evidence |
|---|---|---|
| Base model loaded | ✅ **Reported** | Lit review §4.5/§7: strict checkpoint load, no missing/unexpected keys, GPU load on Kaggle T4. Teammate's report; no notebook in repo |
| LoRA injected | ✅ **Reported** | §5.2: rank 16, alpha 32 (scale 2), 104 modules, 10,977,280 trainable / 982,791,088 total (≈1.117%) |
| Training started | ❌ Not started | §7: "Actual LoRA fine-tuning: Not started"; dataset attach, cleaning, preprocessing and dry run all pending |
| Training completed | ❌ | — |
| Adapter saved | ❌ | — |
| Validated | ❌ | — |
| Improvement measured | ❌ | the review itself says improvements will be reported only after experiments |
| Integrated | ❌ | no service, no app code |

**Request to user:** the teammate's Kaggle notebook (link or `.ipynb`) and any saved adapter (`.safetensors`) aren't in this repo or this workspace. Please share them. Until then, the two ✅ rows rest only on the document, not on a reproducible artifact.

## 2. Training plan (from the review; to be executed by the AI teammate)
- Env: Kaggle, 1× T4 (15.6 GB). Note: the T4 has no native BF16 support. The review lists BF16; verify it actually runs (it may silently fall back or be slow) and use FP16 with loss scaling if needed. Other settings: AdamW8bit, grad checkpointing, batch 1 × accum 8, lr 1e-4 cosine, 10 epochs.
- Data: Dress Code **upper-body** subset → clean → split (fixed seed, held-out validation never used in training) → resize 576×864 → DWPose → FASHN Human Parser → agnostic masks → cache.
- Milestones: (1) dry run of 10 steps with loss decreasing on 1 batch; (2) a 1-epoch run with checkpoints every N steps (Kaggle sessions time out after 12 h, so the run has to resume from a checkpoint); (3) full run; (4) save adapter only (`peft` `save_pretrained`) with a config JSON and the base-checkpoint hash.

## 3. Evaluation (to claim "improvement measured")
The same held-out validation pairs run through the base model and base+LoRA. Metrics: SSIM, LPIPS (paired), FID/KID (unpaired, with the sample size reported) and garment-region colour ΔE, plus a blind visual A/B by ≥3 people. Report means with confidence intervals and n. Never compare against numbers published by FASHN's authors (the review's methodology note says the same).

## 4. Inference service (isolated from the app)
```
vton-service/  (separate folder or repo; own Dockerfile; NOT in frontend/backend images)
  POST /v1/tryon  {person_image, garment_image, category: tops|bottoms} → image/png
  GET  /healthz, GET /v1/model  (base hash, adapter version, licence notice)
```
- Runs on a GPU host (Kaggle or Colab can't serve; options are a university GPU box, or a paid GPU host for the demo only). Must not run on the Supabase/FastAPI host.
- The app would call it only through FastAPI (`/api/v1/tryon`, auth-checked, rate-limited). Uploaded person photos go to a private bucket path `{uid}/...` with a short TTL and are deleted after inference (DPDP Act: biometric-like data, explicit consent screen).
- A feature flag keeps it off by default, so it's not part of SRS acceptance.

## 5. Licences (verify each before any public demo)
| Component | Licence position | Action |
|---|---|---|
| **Dress Code dataset** (aimagelab) | **Non-commercial research use only**; access requires a signed request agreement | OK for the university project. **Any model fine-tuned on it must not be used commercially, which includes the Stylinger startup.** Keep the adapter and anything derived from it out of the startup branches, and record this in the model card |
| FASHN VTON 1.5 code and weights | check the `LICENSE` in `fashn-AI/fashn-vton-1.5` and the Hugging Face model card (not verified in this audit) | record the exact licence and version in `vton-service/LICENSES.md` |
| DWPose, FASHN Human Parser, PEFT, bitsandbytes | check each repo's licence and weight terms | same |
| Person images used in demos | consent needed | consent form; no scraping |

## 6. Gate to "integrated"
Adapter saved + validated + improvement measured (§3), licences recorded, consent flow implemented, change request approved, and FastAPI proxy tests passing. Until then the app shows nothing about try-on.

/**
 * Offscreen document for running the ONNX embedding model.
 * Loaded once, stays alive as long as the background needs it.
 * Communicates via chrome.runtime.onMessage.
 */
import { env, pipeline, type FeatureExtractionPipeline } from '@xenova/transformers';

// Point the model loader at the bundled model files inside the extension
env.allowRemoteModels = false;
env.localModelPath = chrome.runtime.getURL('models/');
env.useBrowserCache = true;

let pipelinePromise: Promise<FeatureExtractionPipeline> | null = null;

function getPipeline(): Promise<FeatureExtractionPipeline> {
  if (!pipelinePromise) {
    console.log('[TabGraveyard/Offscreen] Loading embedding model...');
    pipelinePromise = pipeline(
      'feature-extraction',
      'Xenova/all-MiniLM-L6-v2',
    ) as Promise<FeatureExtractionPipeline>;
    pipelinePromise.then(() => {
      console.log('[TabGraveyard/Offscreen] Model loaded successfully');
    }).catch(err => {
      console.error('[TabGraveyard/Offscreen] Model load failed:', err);
      pipelinePromise = null; // Allow retry
    });
  }
  return pipelinePromise;
}

// Pre-warm the model on offscreen document load
getPipeline().catch(() => {
  // Will retry on first real request
});

chrome.runtime.onMessage.addListener(
  (
    message: { type: string; payload: { text: string }; target?: string },
    _sender,
    sendResponse: (res: { embedding: number[] } | { error: string }) => void,
  ) => {
    if (message.type !== 'EMBED_TEXT' || message.target !== 'offscreen') {
      return false;
    }

    (async () => {
      try {
        const pipe = await getPipeline();
        const output = await pipe(message.payload.text, {
          pooling: 'mean',
          normalize: true,
        });

        // Convert tensor to plain number[]
        const embedding = Array.from(output.data as Float32Array);
        sendResponse({ embedding });
      } catch (err) {
        console.error('[TabGraveyard/Offscreen] Embedding error:', err);
        sendResponse({ error: String(err) } as unknown as { embedding: number[] });
      }
    })();

    return true; // Keep message channel open
  },
);

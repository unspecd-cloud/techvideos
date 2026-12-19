import { Config } from "@remotion/cli/config";

/**
 * TikTok-friendly master settings.
 * H.264 + CRF 18 + yuv420p survives TikTok's re-encode with minimal loss.
 */
Config.setCodec("h264");
Config.setCrf(18);
Config.setPixelFormat("yuv420p");
Config.setX264Preset("slow");

// Lossless PNG intermediate frames: no banding in the dark gradients, and the
// encoder gets true limited-range yuv420p (JPEG frames would yield yuvj420p).
Config.setVideoImageFormat("png");
// Tag the stream as BT.709 so phones/TikTok show the intended colours.
Config.setColorSpace("bt709");

// Three.js needs a real WebGL implementation in headless Chrome.
Config.setChromiumOpenGlRenderer("angle");

Config.setOverwriteOutput(true);

// Motion-blur samples mount extra WebGL canvases at the start of each
// transition; give slow (software-GL) machines time to compile shaders.
Config.setDelayRenderTimeoutInMilliseconds(240000);

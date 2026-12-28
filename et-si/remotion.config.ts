import { Config } from "@remotion/cli/config";
Config.setChromiumOpenGlRenderer("swangle");
Config.setBrowserExecutable(process.env.CHROME_PATH ?? null);
Config.setDelayRenderTimeoutInMilliseconds(120000);
Config.setConcurrency(1);

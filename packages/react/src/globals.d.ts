// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings. Write it out in
// each condition: a helper function would keep them in the bundle.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

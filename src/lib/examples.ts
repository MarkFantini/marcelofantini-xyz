/**
 * Example posts, in src/content/examples/, exist to try the design. They show up in `astro dev` and
 * in the preview of a branch, never on the public site. Cloudflare's build says which branch it is
 * building; without that information, as in a local `astro build`, there are no examples.
 */
const branch = process.env.WORKERS_CI_BRANCH;

export const SHOW_EXAMPLES = import.meta.env.DEV || (branch !== undefined && branch !== 'main');

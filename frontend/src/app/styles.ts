import components from "../shared/styles/components.ts";
import markdownPreview from "../shared/styles/markdown-preview.ts";
import tokens from "../shared/styles/tokens.ts";
import image from "../features/image/styles.ts";
import phrase from "../features/phrase/styles.ts";
import http from "../features/http/styles.ts";
import data from "../features/data/styles.ts";
import db from "../features/db/styles.ts";
import timestamp from "../features/timestamp/styles.ts";
import diff from "../features/diff/styles.ts";
import markdown from "../features/markdown/styles.ts";
import command from "../features/command/styles.ts";
import qr from "../features/qr/styles.ts";
import regex from "../features/regex/styles.ts";
import home from "../features/home/styles.ts";
import about from "../features/about/styles.ts";
import settings from "../features/settings/styles.ts";

export default [
    '@import "tailwindcss";',
    '@source not "./src/**/styles.ts";',
    '@source not "./src/shared/styles";',
    tokens,
    components,
    markdownPreview,
    image,
    phrase,
    http,
    data,
    db,
    timestamp,
    diff,
    markdown,
    command,
    qr,
    regex,
    home,
    about,
    settings,
].join("\n");

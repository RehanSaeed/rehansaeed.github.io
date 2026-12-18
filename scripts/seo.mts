import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";
import { load } from "cheerio";
import sharp, { type Metadata } from "sharp";
import { parse } from "yaml";
import type { ISchemaGraph } from "./parity/schema.mts";
import type siteConfiguration from "../site.json";

const directory = process.argv[2] ?? "dist";
const site = JSON.parse(
    await readFile("site.json", "utf8"),
) as typeof siteConfiguration;
const read = (file: string) => readFile(join(directory, file), "utf8");
const localFile = (url: string) => {
    const parsed = new URL(url, site.url);
    assert.equal(
        parsed.origin,
        site.url,
        `Unexpected external SEO URL: ${url}`,
    );
    return decodeURIComponent(parsed.pathname).replace(/^\//, "");
};
const markdownPath = (path: string) =>
    path === "/" ? "index.md" : `${path.replace(/\/$/, "").slice(1)}.md`;
const sitemap = load(await read("sitemap.xml"), { xml: true });
const urls = sitemap("url > loc")
    .map((_, node) => sitemap(node).text())
    .get();
assert.equal(new Set(urls).size, urls.length, "Duplicate sitemap URL");
const full = await read("llms-full.txt");
const sourceKey = (url: string) => new URL(url).href.replace(/\/$/, "");
const fullSources = new Set(
    [...full.matchAll(/^- \*\*Source:\*\* (https:\/\/\S+)$/gm)].map(([, url]) =>
        sourceKey(url),
    ),
);
const discovery = await read("llms.txt");
const markdownSitemap = await read("sitemap.md");
const markdownLinks = (text: string) =>
    new Set(
        [
            ...text.matchAll(
                /\]\((https:\/\/rehansaeed\.com\/[^\s)]+)(?:\s+"[^"]*")?\)/g,
            ),
        ].map(([, url]) => url),
    );
const discoveryLinks = markdownLinks(discovery);
const sitemapLinks = markdownLinks(markdownSitemap);
const images = new Map<string, Metadata>();
let articles = 0;

for (const url of urls) {
    const path = new URL(url).pathname;
    const $ = load(await read(join(localFile(url), "index.html")));
    const meta = (name: string) =>
        $(`meta[property="${name}"],meta[name="${name}"]`).attr("content");
    assert.equal(
        $("link[rel=canonical]").length,
        1,
        `${path}: canonical count`,
    );
    assert.equal($("link[rel=canonical]").attr("href"), url);
    assert(
        !meta("robots")?.includes("noindex"),
        `${path}: indexed noindex page`,
    );
    assert.equal($("html").attr("lang"), site.language, `${path}: language`);
    assert($("title").text().trim(), `${path}: missing title`);
    assert(meta("description")?.trim(), `${path}: missing description`);
    assert.equal(meta("og:url"), url, `${path}: social canonical`);
    assert.equal(meta("og:description"), meta("description"));
    if (path === "/" || /^\/\d+\/$/.test(path)) {
        const page = path === "/" ? 1 : Number(path.split("/")[1]);
        const title = page === 1 ? "Blog" : `Blog - Page ${page}`;
        assert.equal($("title").text(), `${title} - ${site.name}`);
        assert.equal(meta("og:title"), title);
        assert.equal(meta("og:type"), "website");
        assert.equal(
            meta("description"),
            page === 1
                ? `Blog posts and more authored by ${site.author.name}.`
                : `Page ${page} of blog posts authored by ${site.author.name}.`,
        );
        assert.equal($('meta[property^="profile:"]').length, 0);
    }
    const image = meta("og:image");
    assert(image, `${path}: missing social image`);
    assert.match(
        image,
        /^https:\/\/rehansaeed\.com\/_og\/s\/o_[a-f0-9]+\.png$/,
    );
    assert.equal(meta("og:image:width"), "1200");
    assert.equal(meta("og:image:height"), "630");
    assert.equal(meta("twitter:image"), image);
    assert.equal(meta("twitter:card"), "summary_large_image");
    const title = path.startsWith("/tag/")
        ? `# ${meta("og:title")}`
        : /^\/\d+\/$/.test(path)
          ? `Blog - Page ${path.split("/")[1]}`
          : meta("og:title");
    assert.equal(
        meta("og:image:alt"),
        `${title} - ${meta("author")}`,
        `${path}: social image title and author`,
    );
    if (!images.has(image)) {
        images.set(
            image,
            await sharp(join(directory, localFile(image))).metadata(),
        );
    }
    const metadata = images.get(image);
    assert(metadata, `${path}: missing image metadata`);
    assert.equal(metadata.width, 1200);
    assert.equal(metadata.height, 630);

    const scripts = $('script[type="application/ld+json"]');
    assert.equal(scripts.length, 1, `${path}: coherent schema graph`);
    const graph = JSON.parse(scripts.text()) as ISchemaGraph;
    assert.equal(graph["@context"], "https://schema.org");
    const nodes = graph["@graph"];
    const ids = nodes.map((node) => node["@id"]);
    assert.equal(
        new Set(ids).size,
        ids.length,
        `${path}: duplicate schema IDs`,
    );
    const find = (id: string) => {
        const node = nodes.find((node) => node["@id"] === id);
        assert(node, `${path}: missing graph reference ${id}`);
        return node;
    };
    const webpage = find(`${url}#webpage`);
    assert.equal(webpage.url, url);
    const website = find(`${site.url}/#website`);
    assert.equal(website["@type"], "WebSite");
    assert.equal(website.publisher["@id"], `${site.url}/#publisher`);
    assert.equal(website.author["@id"], `${site.url}/#identity`);
    assert.equal(find(website.publisher["@id"])["@type"], "Organization");
    assert.equal(find(website.author["@id"])["@type"], "Person");
    assert.equal(
        website.potentialAction[0].target.urlTemplate,
        `${site.url}/?search={search_term_string}`,
    );
    const article = nodes.find((node) => node["@type"] === "Article");
    if (article) {
        articles++;
        assert.equal(meta("article:author"), `${site.url}/about/`);
        assert.equal(article.url, url);
        assert.equal(article.mainEntityOfPage["@id"], webpage["@id"]);
        assert.equal(article.author["@id"], `${site.url}/#identity`);
        assert.equal(article.publisher["@id"], `${site.url}/#publisher`);
        assert.equal(
            Date.parse(article.datePublished),
            Date.parse(meta("article:published_time") ?? ""),
        );
        assert.equal(
            Date.parse(article.dateModified),
            Date.parse(meta("article:modified_time") ?? ""),
        );
        assert(article.image[0].caption);
        const hero = $(".post__photo");
        assert.equal(
            Number(article.image[0].width),
            Number(hero.attr("width")),
        );
        assert.equal(
            Number(article.image[0].height),
            Number(hero.attr("height")),
        );
    }
    if (path === "/about/") {
        assert([webpage["@type"]].flat().includes("ProfilePage"));
        assert("mainEntity" in webpage && webpage.mainEntity);
        assert.equal(webpage.mainEntity["@id"], `${site.url}/#identity`);
    }
    const list = nodes.find((node) => node["@type"] === "ItemList");
    if (list) {
        list.itemListElement.forEach((item, index) => {
            assert.equal(item.position, index + 1);
        });
        const cards = $(".post-card__title a, .portfolio-card__title a")
            .map((_, a) => {
                const href = $(a).attr("href");
                assert(href, `${path}: missing card link`);
                return new URL(href, site.url).href;
            })
            .get();
        if (cards.length) {
            assert.deepEqual(
                list.itemListElement.map((item) => item.url ?? item.item?.url),
                cards,
            );
        }
    }
    if (path !== "/") {
        const breadcrumb = nodes.find(
            (node) => node["@type"] === "BreadcrumbList",
        );
        assert(breadcrumb, `${path}: missing breadcrumbs`);
        const first = breadcrumb.itemListElement[0].item;
        assert.equal(
            typeof first === "string" ? first : first["@id"],
            `${site.url}/`,
        );
    }

    const mdPath = markdownPath(path);
    const markdown = await read(mdPath);
    const frontmatter = markdown.match(/^---\r?\n([\s\S]+?)\r?\n---/);
    assert(frontmatter, `${path}: Markdown frontmatter`);
    const markdownMetadata = parse(frontmatter[1]) as { canonical_url: string };
    assert.equal(markdownMetadata.canonical_url, url);
    assert(
        markdown.slice(frontmatter[0].length).trim().length > 50,
        `${path}: empty Markdown`,
    );
    const mdUrl = `${site.url}/${mdPath}`;
    const markdownHref = $('link[rel=alternate][type="text/markdown"]').attr(
        "href",
    );
    assert(markdownHref, `${path}: missing Markdown alternate`);
    assert.equal(new URL(markdownHref, site.url).href, mdUrl);
    assert(discoveryLinks.has(mdUrl), `${path}: llms discovery`);
    assert(sitemapLinks.has(mdUrl), `${path}: Markdown sitemap`);
    assert(fullSources.has(sourceKey(url)), `${path}: full export`);
}

const referenceRoutes = (await readFile("tests/parity/urls.txt", "utf8"))
    .trim()
    .split(/\r?\n/);
await assert.rejects(access(join(directory, "200.html")), { code: "ENOENT" });
const additionalPublicRoutes = [
    "/tag/ai/",
    "/tag/artificial-intelligence-ai/",
    "/tag/git-hub-copilot/",
    "/tag/vue-js/",
    "/ai-gone-rogue/",
    "/ai-learnings-from-upgrading-my-blog/",
];
for (const path of [
    ...referenceRoutes,
    ...additionalPublicRoutes,
    "/404-not-found/",
    ...(process.env.LAYOUT_LAB === "1" ? ["/layout-lab/"] : []),
]) {
    const htmlPath =
        path === "/404-not-found/"
            ? "404.html"
            : join(path.slice(1), "index.html");
    const $ = load(await read(htmlPath));
    if (path === "/404-not-found/") {
        assert(
            $("meta[name=robots]").attr("content")?.includes("noindex"),
            "404.html: error document must not be indexed even when served directly",
        );
    }
    if (!$("meta[name=robots]").attr("content")?.includes("noindex")) {
        continue;
    }
    assert(
        !$('link[rel=alternate][type="text/markdown"]').length,
        `${path}: noindex Markdown advertisement`,
    );
    assert(!urls.includes(`${site.url}${path}`), `${path}: sitemap exclusion`);
    assert(
        !fullSources.has(sourceKey(`${site.url}${path}`)),
        `${path}: full export exclusion`,
    );
    await assert.rejects(access(join(directory, markdownPath(path))), {
        code: "ENOENT",
    });
}
for (const links of [discoveryLinks, sitemapLinks]) {
    for (const url of links) {
        await access(join(directory, localFile(url)));
    }
}
const robots = await read("robots.txt");
assert.deepEqual(
    [...fullSources].sort(),
    urls.map(sourceKey).sort(),
    "Full export includes only public sitemap pages",
);
assert.doesNotMatch(robots, /Content-Usage:/);
assert.match(robots, /Content-Signal: ai-train=yes, search=yes, ai-input=yes/);
assert.match(robots, /User-agent: \*\s+Allow: \//);
assert(!/^Disallow:\s*\/.+/m.test(robots));
for (const path of additionalPublicRoutes) {
    assert(
        urls.includes(`${site.url}${path}`),
        `${path}: approved public page`,
    );
}
assert.equal(
    urls.length,
    referenceRoutes.length - 5 + additionalPublicRoutes.length,
    "All and only public reference pages and approved additions indexed",
);
assert.equal(articles, 104, "Every published article has a schema graph");
assert.equal(
    images.size,
    urls.length,
    "Every public page has a distinct social card, not the homepage card",
);
console.log(
    `Verified ${urls.length} public SEO/Markdown pages, ${articles} articles, ${images.size} 1200x630 social cards and explicit AI training policy.`,
);

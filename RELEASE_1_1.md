# TypeSlayer 1.1 release and search setup

## Publish through the existing Pages project

The release branch is `codex/typeslayer-v1.1`. The public origin is `https://typeslayer.pages.dev`. Confirm the actual production branch in Cloudflare before merging. The local repository has an `origin/main` tracking branch, but that alone does not confirm Pages configuration.

1. In Cloudflare, open Workers & Pages, then the existing TypeSlayer project. Record the current successful production deployment so it can be restored.
2. Confirm the Git-connected repository is `Delfrost/TypeSlayer`, root directory is `client`, build command is `npm run build`, output directory is `dist`, and Node is 22.12 or newer.
3. Confirm production `API_ORIGIN` points to the existing HTTPS backend. Configure preview `API_ORIGIN` separately. Authenticated preview testing requires a backend configured for the preview origin. The API guide explains `CLIENT_URL`. Keep credentials in the hosting environment.
4. Push `codex/typeslayer-v1.1` and open a pull request against the configured production branch. Enable preview builds for this branch if branch controls restrict them. Wait for CI and the Cloudflare preview build to pass.
5. On the preview URL, check all six chapter entries, a complete Foundry run, reduced effects, narrow screens, sign-in, and saving results against the preview backend. Check that `/robots.txt` and `/sitemap.xml` serve their intended text and XML. Cloudflare normally adds `X-Robots-Tag: noindex` to preview deployments. Verify that header there.
6. Merge the reviewed pull request into the configured production branch. Cloudflare builds and publishes through the existing project. The existing site serves during the build. The deployment switches the content at the same public URL.
7. Check the production homepage, game start, the Foundry, API health, account flow, and result saving. Verify that production has no `noindex` directive. Existing open tabs can retain old JavaScript until refreshed, so check an already-open tab as well as a fresh visit.
8. If the release fails production checks, use Deployments, select the previous successful production deployment, and choose Rollback to this deployment. A frontend rollback does not reverse backend or database changes. This release's search additions require no database migration.

For a Direct Upload project, upload the build to the same project using a deployment method that includes `client/functions`. Dashboard asset-only uploads do not package the API proxy. Confirm the project's deployment method before selecting a command.

Cloudflare references

- https://developers.cloudflare.com/pages/configuration/preview-deployments/
- https://developers.cloudflare.com/pages/configuration/rollbacks/

## Search foundations implemented

The build writes a descriptive title, description, canonical URL, Open Graph metadata, a sharing image, and factual VideoGame structured data into the HTML. It also renders the game description and common questions before JavaScript runs. The same instructions appear on the interactive homepage, so content stays consistent. `robots.txt` permits public crawling and excludes the API. The sitemap lists the homepage, which is currently the game's only public content URL.

The canonical origin is the existing `https://typeslayer.pages.dev/`. If a custom domain becomes primary, update the canonical, sharing URLs, structured data and sitemap together and redirect the old origin.

## Connect measurement after publication

1. Add `https://typeslayer.pages.dev/` as a URL-prefix property in Google Search Console. Verify with Google's HTML file or meta tag. The exact token comes from the owner's Search Console account.
2. Submit `https://typeslayer.pages.dev/sitemap.xml`. Inspect the homepage URL and request indexing after confirming the rendered page and canonical are correct.
3. Add the site to Bing Webmaster Tools, verify ownership or import the verified Search Console property, and submit the sitemap.
4. Record the launch date. Review indexed pages, impressions, clicks, queries and crawl problems weekly. Track branded searches such as TypeSlayer and relevant queries such as free typing adventure game and typing game with bosses. Search Console measures Google Search traffic. Referrals from AI products can be measured through analytics when the referrer is provided.

## Content for search and AI answers

The homepage now answers how to play, account requirements, untimed practice, the six chapters, combos, relics and supported input. These are the first answer-focused pages people and search systems can read.

The next content work should follow actual player questions and search data. Publish a useful how-to-play page, explain how active campaign WPM differs from ranked trial WPM using the implemented formulas, and add chapter guides with original screenshots. Give each published page a stable URL, descriptive title and internal links, then add it to the sitemap. Avoid publishing empty pages for keyword variations.

Share real gameplay demonstrations and accurate launch posts in relevant communities that allow them. Earn mentions through the game and useful guides. Indexing, rankings and AI citations depend on the search services and are not guaranteed by metadata or structured data.

Google's guidance for AI search uses the same crawlability, quality and search fundamentals. There is no special schema required for generative AI search.

- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide

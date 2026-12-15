export const USAGE = `realstack CLI — Config-as-Code & outils IA

Usage:
  realstack init [--force]
  realstack project init <directory> --slug <slug> --preset <blog|ecommerce|saas|community|portfolio|directory> [--name <name>] [--api-url <url>]
  realstack blueprint diff|plan|apply [--dry-run]
  realstack recipe list|check|apply <recipeId> [--site <slug>]
  realstack canvas validate <file> [--site <slug>]
  realstack canvas generate <prompt> [--entity <uid>] [--site <slug>]
  realstack sdk generate [--out <dir>]
  realstack mcp configure
  realstack audit [links|dlq|hygiene|wiki-history|routes] | export | import | transfer
  realstack audit routes [siteSlug]
  realstack audit site [siteSlug]
  realstack audit dlq [--site <slug>] [--status failed|replayed] [--replay-all]
  realstack audit hygiene [--dir path] [--max 100]
  realstack audit wiki-history <slug> [--site <slug>]
  realstack sites clone <sourceSlug> <targetSlug> [--name <name>] [--no-content]
  realstack users role <siteSlug> <userId> <roleSlug>
  realstack users me <siteSlug> --token <token> [--username <name>]
  realstack users password <siteSlug> --token <jwt> --current <pwd> --next <pwd>
  realstack authors show <siteSlug> <handle>
  realstack manifest <siteSlug>
  realstack community stats <siteSlug>
  realstack community trending <siteSlug> [--entity <uid>] [--limit <n>]
  realstack community contributors <siteSlug> [--limit <n>]
  realstack community tags <siteSlug> [--limit <n>]
  realstack community neighbors <siteSlug> <entityUid> <slug>
  realstack community activity <siteSlug> [--kind <kind>] [--limit <n>]
  realstack community comments <siteSlug> [--post <slug>] [--entity <uid>]
  realstack community summary <siteSlug>
  realstack community share <siteSlug> [--path <path>] [--title <title>]
  realstack community forms <siteSlug>
  realstack community form-stats <siteSlug> <uid>
  realstack notifications list <siteSlug> [--handle <h>] [--unread]
  realstack notifications read <siteSlug> [--handle <h>] [--id <id>]
  realstack snapshot diff <snapshotId> [--json]
  realstack forms list|export <uid>|apply <file.json>|submissions <uid>|moderate <submissionId>|bulk-moderate <idsCsv>|export-submissions <uid> [--site <slug>] [--format csv|json] [--out file] [--status draft|pending|published|rejected]
  realstack forms export-schema <siteSlug> <uid> [--out <file>]
  realstack forms import-schema <siteSlug> <file>
  realstack forms stats <siteSlug> <uid>
  realstack forms pending <siteSlug> [--status pending|draft|published|rejected] [--q <text>] [--form <uid>]
  realstack theme get|set [--site <slug>] [--mode dark|dim|light] [--bg <color>] [--var key=value]
  realstack theme export <siteSlug>
  realstack theme import <siteSlug> <file.json>
  realstack theme mode <siteSlug> <dark|dim|light>
  realstack content react <entity> <docId> [--site <slug>] [--type like|upvote|bookmark]
  realstack docs rollback <siteSlug> <entityUid> <docId> <version>
  realstack docs markdown <siteSlug> <entityUid> <slug>
  realstack search <siteSlug> [query] [--tag <tag>] [--entity <uid>] [--limit <n>] [--sort relevance|recent|likes] [--json]

Config: REALSTACK_API_URL, REALSTACK_API_TOKEN, REALSTACK_SITE_SLUG
        ou realstack.config.json { "baseUrl", "token", "siteSlug" }
`

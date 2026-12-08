# Shared starter releases

A push to main runs the Blank production build and checks that the tested
commit can be packaged. The release tag is `starter-<commit>`. Both MCP
backends resolve that release in CI and check out the exact tagged commit.

The backends check for releases on a schedule and can also be synced manually
from their Actions tab. Each builds the actual Sites and Slides payloads from
its MCP code and tests the backend before committing the new snapshot and
calling its regular deployment workflow.

Outrender packages the shared files as-is. Sitify merges changes from its last
recorded shared commit and supplies its own brand and catalogue files. A
conflict stops the sync before publication. Resolve it in Sitify's snapshot
and record the new base together, then rerun the sync.

Every deployed starter is served from the bundled snapshot, and Doctor
compares its hash with the installed version. GitHub is used during CI only.

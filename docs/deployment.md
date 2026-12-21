# Publish Quest

Only frontend/dist/quest/browser/ is deployed. The [host configuration](../frontend/projects/quest/public/staticwebapp.config.json)
returns the shell for client routes and 404 for missing assets. Mutable files revalidate.
Hashed scripts and CSS cache for one year. HTTPS, HSTS, frame denial, MIME checks
and the shell's YouTube allowlist apply. See [Azure configuration](https://learn.microsoft.com/en-us/azure/static-web-apps/configuration)
and [ADR 0007](adr/0007-static-host.md).

## Windows local installation

[Quest](https://quest.local) uses 127.0.0.4 on port 443. The Windows task **Quest Local** runs at boot under the installing account with limited privileges, including on battery. No cloud settings are needed.

1. Install the workspace dependencies with `npm ci` in frontend. From the repository root run `node tools/local/deploy.mjs` as the rider to prepare the current main build.
2. From an elevated Windows PowerShell under that same account run `.\tools\local\install.ps1`. This adds a hosts entry, trusts a self-signed server certificate for quest.local on this machine and registers the task. Keep the checkout and Node at their installed paths. Keep %LOCALAPPDATA%\QuestLocal private. It contains the key, password and releases. Before the two-year certificate expires, remove its exact thumbprint from the machine Root and user My stores, remove quest.pfx, quest.cer and password from that directory and rerun the installer.
3. In this checkout run `git config --local core.hooksPath tools/local/hooks` once. A normal main commit adding or changing a numbered issue to Completed stages the next patch in VERSION and publishes the committed snapshot synchronously. Keep dependencies current. The first release starts at 1.0.0. An open issue or an edit to completed notes leaves the release unchanged.
4. Run `.\tools\local\check.ps1` after publishing. Compare active.json's commit to `git rev-parse HEAD` after a completion. The task notices the new release within a second. Reopen Quest after its offline cache updates. Check the version below the cards on Routes. A ride in progress keeps running.
5. A post-commit failure cannot undo the commit. Correct the reported build error and run `node tools/local/deploy.mjs` again. For rollback revert the change and deploy that commit. Restart the task after host script changes. To uninstall, remove the task, certificate, hosts line, local release folder and this checkout's hooksPath setting.

## Android tablet on home Wi-Fi

1. Finish the Windows installation first. Connect to your trusted home network and reserve
   the PC's IPv4 address in the router. The tablet and PC must be able to reach each other.
   Everyone on this subnet can fetch the static app. Ride history stays on each device.
2. From elevated PowerShell 7.4 or newer as the same rider, run
   `.\tools\local\install-wifi.ps1` in the checkout. For a renamed adapter pass
   `-InterfaceAlias 'adapter name'`. The command prints the URL and SHA-256 fingerprint.
   It registers **Quest Wi-Fi** at startup and scopes **Quest-Home-HTTPS** to the Node
   executable, adapter, local address, TCP 8443 and connected IPv4 subnet across Windows
   network categories. The task checks the saved network profile every ten seconds.
   Keep router port forwarding disabled. Run `node tools/local/check-wifi.mjs` to verify
   the live certificate and version on the PC after any deployment.
3. Transfer only `%LOCALAPPDATA%\QuestLocal\Quest-WiFi.crt` by USB to the tablet.
   A CA grants device-wide trust. Verify the file against the fingerprint from the installer
   or `Get-FileHash "$env:LOCALAPPDATA\QuestLocal\Quest-WiFi.crt"`. Never transfer the
   private key or install a certificate from an unverified download.
4. Search Android Settings for **Install a certificate** under **Encryption & credentials**.
   Choose **CA certificate**, authenticate and select the transferred file. Menu names
   vary by device. See [Android certificate settings](https://support.google.com/pixelphone/answer/2844832).
5. Open the printed HTTPS URL in Chrome. Stop if there is a certificate warning. Check
   the version on Routes and allow the first offline cache to finish. Each address has its
   own browser storage. Keep using the same address to access previous rides.

To disable sharing run `.\tools\local\install-wifi.ps1 -Remove` elevated. This removes
the task and firewall rule. Remove the matching Quest Wi-Fi CA from Android's user
credentials. For permanent removal or renewal, delete only `wifi.json`, `wifi.key`,
`wifi.pem` and `Quest-WiFi.crt` under `%LOCALAPPDATA%\QuestLocal` and any transferred copies.
Before the one-year certificate expires or after an IP change, repeat setup with a fresh
certificate. The signing key was discarded at creation.

## Optional Azure owner setup

1. Create a resource group and Azure Static Web App in the intended subscription.
   Choose Other for the source, leave the API empty and record the group, site name and HTTPS hostname.
2. Create a single-tenant Microsoft Entra application and service principal. Under Certificates
   and secrets add a GitHub Actions federated credential for QuinntyneBrown/quest, Branch main.
   Check subject `repo:QuinntyneBrown/quest:ref:refs/heads/main`, issuer
   https://token.actions.githubusercontent.com and audience api://AzureADTokenExchange.
   See [Microsoft's OIDC guide](https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect).
3. Grant this identity permission to read the site and list its deployment secrets
   scoped to this Static Web App only. Protect main and review workflow edits.
4. Set the Actions repository variables AZURE_CLIENT_ID (application ID),
   AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, QUEST_RESOURCE_GROUP and finally
   QUEST_STATIC_WEB_APP (site name). The deploy job reads and masks the token at runtime.
5. After a reviewed push to main, check all jobs, HTTP to HTTPS redirection,
   a direct refresh of /routes/pyramid-30/ride, response headers and 404 for missing assets.
   Run the [release checklist](release.md). Unset QUEST_STATIC_WEB_APP to stop publishing.
   To roll back, revert through normal review and publish the passing build.

# Publish Quest

Only frontend/dist/quest/browser/ is deployed. The [host configuration](../frontend/projects/quest/public/staticwebapp.config.json)
returns the shell for client routes and 404 for missing assets. Mutable files revalidate.
Hashed scripts and CSS cache for one year. HTTPS, HSTS, frame denial, MIME checks
and the shell's YouTube allowlist apply. See [Azure configuration](https://learn.microsoft.com/en-us/azure/static-web-apps/configuration)
and [ADR 0007](adr/0007-static-host.md).

## One-time owner setup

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

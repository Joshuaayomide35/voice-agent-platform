# Keeping Nicky's keys in Azure Key Vault

In production, Nicky reads her API keys and passwords from **Azure Key Vault**
when she starts. They don't need to be in the `.env` file. Nothing is stored
on disk, and values are never written to the logs (only the names).

## What goes in the vault

Make one secret per item. The name is the `.env` name with `-` instead of `_`:

| Secret name in the vault | What it is | Needed |
|---|---|---|
| `XAI-API-KEY` | Grok (xAI) API key | yes (or OpenAI) |
| `OPENAI-API-KEY` | OpenAI API key (backup voice + chat summaries) | recommended |
| `DATABASE-URL` | `postgres://nicky_app:<password>@127.0.0.1:5432/nicky_agent` | yes |
| `ADMIN-USER` | Login name of the admin page | optional |
| `ADMIN-PASSWORD-HASH` | Admin page password hash (`npm run admin-password` makes it) | optional |

A secret that isn't in the vault keeps its value from `.env`. To use other
names, set for example
`AZURE_KEY_VAULT_SECRETS=XAI_API_KEY=nicky-xai-key,OPENAI_API_KEY=nicky-openai-key`.

## Step 1 (Azure, once)

1. In the Azure portal, open Nicky's VM → **Identity** → System assigned → **On** → Save.
2. Open the Key Vault → **Access control (IAM)** → Add role assignment →
   **Key Vault Secrets User** → Managed identity → pick Nicky's VM → Save.
   (If the vault uses access policies instead: Access policies → Create → Secret
   permissions **Get** → pick the VM.)
3. Add the secrets above (Key Vault → Secrets → Generate/Import), or with the CLI:
   ```bash
   az keyvault secret set --vault-name <vault-name> --name XAI-API-KEY --value '<key>'
   ```

Not on an Azure VM? Use a service principal instead: put `AZURE_TENANT_ID`,
`AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET` in `.env` and give that app the same role.
App Service / Container Apps managed identity also works with no extra settings.

## Step 2 (on Nicky's server)

```bash
sudo bash nicky-service/deploy/key-vault.sh https://<vault-name>.vault.azure.net
```

It turns the vault on, restarts Nicky and checks the log. If the vault doesn't
work, it switches back to `.env` by itself so Nicky stays up, and prints why.

When it works, remove the keys from `.env`:

```bash
sudo bash nicky-service/deploy/key-vault.sh https://<vault-name>.vault.azure.net --clean
```

Back to `.env` only: `sudo bash nicky-service/deploy/key-vault.sh off`

## Rotating a key

Add a new version of the secret in the vault, then `sudo systemctl restart nicky-agent`.

## Check

`journalctl -u nicky-agent | grep key_vault` shows
`key_vault_loaded` with the names that came from the vault, or `key_vault_failed`
with the reason (no identity, no permission, wrong vault address).

Note: when the vault is on, the "Set OpenAI key" script and admin-password
changes still write to `.env`, but the vault value wins on the next restart.
Change those in the vault instead.

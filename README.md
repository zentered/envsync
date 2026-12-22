# EnvSync

<p align="center">
  <img height="150" src=".github/assets/cloud-icon.jpeg">
</p>

<p align="center">
  <a href="https://github.com/zentered/envsync/actions/workflows/test.yml"><img alt="Unit Test status" src="https://github.com/zentered/envsync/actions/workflows/test.yml/badge.svg"></a>
  <a href="https://github.com/zentered/envsync/actions/workflows/publish.yml"><img alt="Unit Test status" src="https://github.com/zentered/envsync/actions/workflows/publish.yml/badge.svg"></a>
  <a href="https://semantic-release.gitbook.io/semantic-release/"><img alt="Semantic Release bagde" src="https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg"></a>
  <a href="https://zentered.co"><img alt="Semantic Release bagde" src="https://img.shields.io/badge/>-Zentered-lightgrey?style=flat"></a>
</p>

`EnvSync` is an attempt to make it easier for developers to initialize an
environment or update environment variables with on a single source of truth.

`EnvSync` currently works with Google Cloud Platform (Secrets Manager). It reads
the environment configuration from an `.env.example` file that is commonly used
to help developers get started with a new project, fetches the values from the
Google Cloud Platform (Secrets Manager) and intelligently merges them with your
existing `.env` file.

**Merge Behavior**: When you run `envsync`, it will:

- Update keys from `.env.example` in your existing `.env` file
- Preserve any custom keys in `.env` that aren't in `.env.example`
- Create a new `.env` file if one doesn't exist

For example, if you have the following `.env.example` file:

```bash
GCP_PROJECT=myproject-dev
API_URL=http://localhost:3000

AUTH0_CLIENT_SECRET=envsync//auth0-api-client-secret/latest
```

Will write the following `.env` file:

```bash
GCP_PROJECT=myproject-dev
API_URL=http://localhost:3000

AUTH0_CLIENT_SECRET=secret-value-from-gcp-project
```

**Important**: The first variable in the example should be `GCP_PROJECT` as
we're using that to determine the right project.

### Installation & Usage

```bash
    npm install @zentered/envsync
    # pnpm i @zentered/envsync
    # yarn add @zentered/envsync
```

#### Two things are required to use `EnvSync`:

1. An `.env.example` file (use `envsync//[variable]` to indicate a variable that
   should be fetched from Secrets Manager). The first variable should be
   `GCP_PROJECT` with the valid project id
2. Google Cloud credentials with permission to read the secrets (role
   `roles/secretmanager.secretAccessor`), in a project with the Secret Manager
   API enabled

`EnvSync` finds the credentials through
[Application Default Credentials](https://cloud.google.com/docs/authentication/application-default-credentials).
On your own machine, sign in once with the
[gcloud CLI](https://cloud.google.com/sdk/docs/install):

```bash
gcloud auth application-default login
```

`EnvSync` does not read a key file from the project folder. If you must use a
service account key, keep it outside the project and set
`GOOGLE_APPLICATION_CREDENTIALS` to its path.

`EnvSync` is a CLI tool. You can run it with `npx envsync` or add it as a
`script` in `package.json`:

```json
{
  "scripts": {
    "envsync": "envsync"
  }
}
```

#### Optional: Specifying the `.env` file:

Note: this is an anti-pattern and should be avoided. Environment variables
belong in the environment, not in the codebase. See
[12 factor app](https://12factor.net/config).

- If you have multiple `.env` files, you can provide the filename as an
  argument. The `.env` example file must end in `.example`
- Usage: `npx envsync .env.development.example` will create `.env.development`

Note: apps that read the generated `.env` with `util.parseEnv` or `--env-file`
should run Node 22.16 or later, or Node 24 or later. Older parsers can read
multi-line values differently.

Values with spaces or shell characters are written in single quotes so the file
is safe to source in a shell. Node and dotenv strip the quotes. Other
`--env-file` readers, for example `docker run --env-file`, may keep them.

## Contributing

See [CONTRIBUTING](CONTRIBUTING.md).

## License

See [LICENSE](LICENSE).

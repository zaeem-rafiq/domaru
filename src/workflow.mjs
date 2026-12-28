import { ACTION_REF } from './constants.mjs';

export function renderWorkflow() {
  return `name: Domaru Gate

on:
  pull_request:
    types: [opened, edited, synchronize, reopened]

permissions:
  contents: read
  pull-requests: write

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: ${ACTION_REF}
        with:
          github_token: \${{ github.token }}
          require_criteria: false
          post_comment: true
`;
}

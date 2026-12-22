# Security Policy

## Reporting a Vulnerability

Please report vulnerabilities through [GitHub private vulnerability reporting](https://github.com/hexojs/hexo/security/advisories/new). Do not open a public issue, discussion, or pull request.

Before reporting, please read the threat model below. Reports that fall outside it will be closed.

## Threat Model

Hexo is a static site generator that runs locally or in CI under the control of the site owner. Everything the site owner controls is trusted input.

Issues that require an attacker to already be able to modify trusted input are not considered vulnerabilities, regardless of the type of issue. This applies to all versions of Hexo. If you build content from untrusted contributors, isolate the build environment yourself.

### Out of scope

The following are examples of issues that are not considered vulnerabilities:

- File writes or reads outside `public_dir` caused by trusted input, such as a `permalink` containing `../`
- Arbitrary code execution through trusted input, such as configuration, data files, or templates
- HTML or JavaScript in content being output to the generated site as-is. If a helper or tag fails to escape its output, please report it as a regular bug in a public issue.
- Vulnerabilities in third-party themes or plugins. Please report these to their maintainers.

### In scope

Issues that can be triggered without modifying trusted input are in scope.

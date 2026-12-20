+++
title = "Deploying a Hugo site to S3 and CloudFront with Terraform"
date = 2026-12-12
description = "A bucket, a CDN, a certificate and a deploy role — the whole static-site stack as code."
tags = ["terraform", "aws", "cloudfront", "hugo"]
+++

This site is a folder of Markdown that Hugo turns into HTML. Hosting that takes very little: somewhere to keep the files, something to serve them quickly over HTTPS, and a safe way for CI to update them. On AWS that’s an S3 bucket, a CloudFront distribution and one IAM role.

I wanted all of it in [Terraform](https://developer.hashicorp.com/terraform), so tearing the site down and standing it back up is a single command.[^1]

## Why S3 and CloudFront

A static site needs no servers. S3 stores the files for almost nothing, and CloudFront serves them from close to the reader, with a free certificate from ACM.[^2]

## The bucket stays private

{{< note >}}**Block all public access on the bucket.** CloudFront doesn’t need it, and it rules out a whole class of mistakes.{{< /note >}}

The bucket is never public. CloudFront reads from it through an origin access control, and the bucket policy lets in that one distribution and nothing else.

```hcl {filename="modules/aws-static-site/main.tf" hl_lines="5-8" note="Highlighted: the part that keeps the bucket private."}
resource "aws_s3_bucket" "site" {
  bucket = var.domain
}

resource "aws_cloudfront_origin_access_control" "site" {
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
}
```

{{< figure src="architecture.svg" caption="Top: how a page reaches a reader. Bottom: how a change gets there." alt="Readers reach CloudFront through Route 53; CloudFront reads the private S3 bucket. Deploys run in GitHub Actions, assume an IAM role with OIDC, sync to S3 and invalidate CloudFront." >}}

## Certificates and DNS

The certificate has to live in `us-east-1` for CloudFront to use it, whatever region the rest of the site is in. Route 53 points the apex and `www` at the distribution with alias records.

## Deploying from CI

With the infrastructure in place, deploying is three steps in CI: build with Hugo, sync the output to the bucket, and invalidate the cache.

1. `hugo --minify`
2. `aws s3 sync public/ s3://bucket --delete`
3. `aws cloudfront create-invalidation --paths "/*"`

The next part covers how CI gets permission to do that without a stored key.

[^1]: `terraform destroy`, then `terraform apply`. The only thing that survives is the state bucket.
[^2]: The certificate is free; you pay for requests and data out, which for a personal site rounds to zero.

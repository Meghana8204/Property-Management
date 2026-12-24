# Local infrastructure
Root compose.yaml launches the supporting development services; API, web and worker run on the host via pnpm dev for easy Android Studio debugging. Production containers, cloud Terraform, ingress, TLS, secrets and VPC topology are deferred until hosting provider/geography are approved. Do not deploy local compose to production.

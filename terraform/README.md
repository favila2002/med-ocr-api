# Terraform for VisionApp

Sets up the GCP + Kubernetes stuff for this project:

- Required APIs (including Cloud Vision)
- Custom VPC + subnet (with pods/services secondary ranges)
- Artifact Registry
- GKE Autopilot + Workload Identity
- Runtime service account
- Namespace, KSA, Deployment, LoadBalancer, HPA

## Cost note

Autopilot + LoadBalancer will keep charging even if you're not hitting the API. Tear it down when you're done:

```bash
terraform destroy
```

## Prerequisites

- Terraform
- gcloud
- Docker Desktop
- Billing enabled on your GCP project

```bash
gcloud auth application-default login
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

## Deploy order

1. Copy tfvars and apply:

```powershell
cd terraform
Copy-Item terraform.tfvars.example terraform.tfvars
# set project_id in terraform.tfvars
terraform init
terraform plan
terraform apply
```

2. Push the image (pods won't go healthy without it):

```powershell
cd ..
$env:GOOGLE_CLOUD_PROJECT = "YOUR_PROJECT_ID"
npm run image:publish
```

3. Restart + test:

```powershell
kubectl rollout restart deployment/visionapp -n visionapp
kubectl get pods,svc,hpa -n visionapp
npm run test:gke
```

## Notes

`wait_for_rollout = false` on the Deployment so `terraform apply` doesn't sit there forever waiting on image pulls / probes. Check pods with `kubectl get pods -n visionapp`.

Vision doesn't ship a nice product IAM role like Translate/Speech, so the runtime SA gets `roles/serviceusage.serviceUsageConsumer`. Images go in the request body — nothing is read from GCS.

## Destroy

```bash
terraform destroy
```

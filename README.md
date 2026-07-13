# VisionApp: **Healthcare-style OCR / document digitization API**

A containerized Node.js service that accepts document images and returns extracted text using Google Cloud Vision OCR, deployable to GKE with Terraform.

> **POC disclaimer:** Demonstrates cloud patterns for healthcare-style document digitization. Not production-ready and not HIPAA/PHI compliant. Do not send real patient data. Sample images are synthetic.

## Highlights

- REST API built with **Node.js / Express** for image upload and OCR
- Integrates **Google Cloud Vision** (`DOCUMENT_TEXT_DETECTION`) with **Workload Identity** on GKE
- **Google distroless** runtime for a smaller container attack surface
- **Terraform-managed** GCP infrastructure: custom VPC, APIs, Artifact Registry, GKE Autopilot, IAM, and Kubernetes resources

## Architecture

```mermaid
flowchart LR
    Client["Client / curl"] --> LB["GKE LoadBalancer"]
    LB --> App["VisionApp Pod\nNode.js + Express\ndistroless"]
    App --> Vision["Google Cloud\nVision API"]
    App -.-> WI["Workload Identity"]
    WI -.-> GSA["GCP Service Account"]
    GSA -.-> Vision
    Dev["Developer"] --> AR["Artifact Registry"]
    AR --> App
    TF["Terraform"] --> VPC["Custom VPC"]
    TF --> GKE["GKE Autopilot"]
    TF --> AR
    TF --> IAM["IAM + WI binding"]
```

**Request flow:** client uploads an image → Express validates the file → Cloud Vision OCR extracts text → JSON response.

## Deployment

![VisionApp workload on GKE Autopilot](docs/gke-workload.png)

Live on GKE Autopilot — 1/1 pods, status OK.

## Tech Stack

| Layer | Technologies |
| -------------- | ----------------------------------------- |
| Backend | Node.js 20+, Express 5, Multer |
| Cloud API | Google Cloud Vision (DOCUMENT_TEXT_DETECTION) |
| Containers | Docker, Google distroless Node.js 22 |
| Orchestration | Kubernetes (GKE Autopilot, HPA, rolling updates) |
| Infrastructure | Terraform (Google + Kubernetes providers) |
| Network | Custom VPC and subnetwork |
| Registry | Google Artifact Registry |
| Auth | Workload Identity |

## API

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| `GET` | `/healthz` | Health check |
| `POST` | `/ocr` | Upload an image (form field: `image`) |

**Example response**

```json
{
  "text": "Patient Name: Jane Doe\nDOB: 01/15/1980\nAllergies: Penicillin",
  "locale": "en",
  "confidence": 0.98
}
```

**Supported images (v1):** PNG, JPEG, WebP (max 10 MB)

## Getting Started

### Prerequisites

- Node.js 20+
- [Google Cloud SDK](https://cloud.google.com/sdk) (`gcloud`)
- Docker Desktop
- Terraform

### 1. Clone the repository

```bash
git clone https://github.com/favila2002/med-ocr-api.git
cd med-ocr-api
npm install
```

### 2. Authenticate with Google Cloud

```bash
gcloud auth login
gcloud auth application-default login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable vision.googleapis.com
```

### 3. Deploy infrastructure with Terraform

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
```

Set `project_id` in `terraform.tfvars`, then:

```bash
terraform init
terraform apply
```

### 4. Publish the container image

```bash
cd ..
npm run image:publish
```

### 5. Apply Kubernetes resources

```bash
cd terraform
terraform apply
kubectl rollout restart deployment/visionapp -n visionapp
```

### 6. Connect to the cluster and test

```bash
gcloud container clusters get-credentials visionapp --region us-central1 --project YOUR_PROJECT_ID
kubectl get pods,svc,hpa -n visionapp
```

```bash
npm run test:gke
```

Or test manually:

```bash
IP=$(kubectl get service visionapp -n visionapp -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
curl http://$IP/healthz
curl -X POST http://$IP/ocr -F "image=@samples/intake-form.png"
```

See [`terraform/README.md`](terraform/README.md) for infrastructure details.

### Tear down

```bash
cd terraform
terraform destroy
```

## Scripts

| Command | Description |
| ----------------------- | ----------------------------------------- |
| `npm start` | Run the API locally |
| `npm run test:local` | Local smoke test (health + OCR) |
| `npm run docker:build` | Build local Docker image |
| `npm run test:docker` | Build, run container, smoke test |
| `npm run image:publish` | Build and push image to Artifact Registry |
| `npm run test:gke` | End-to-end test against GKE |

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE).

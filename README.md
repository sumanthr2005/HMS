# MedOps — Cloud-Native Hospital Management with DevOps

A production-grade, SaaS-style hospital management platform with authentication, patient and doctor management, appointment scheduling, monitoring, and full DevOps automation.

## Quick start (one command)

After cloning the repository:

```bash
docker compose up --build
```

**No manual configuration required.** No `.env` file needed—all configuration is provided by Docker Compose.

- **Frontend (UI):** http://localhost:3000  
- **Auth API:** http://localhost:3001  
- **Patient API:** http://localhost:3002  
- **Doctor API:** http://localhost:3003  
- **Appointment API:** http://localhost:3004  
- **Prometheus:** http://localhost:9090  
- **Grafana:** http://localhost:3030 (login: `admin` / `admin`)

On first run, a seed job creates an admin user and sample data. Log in with:

- **Email:** `admin@medops.local`  
- **Password:** `admin123`

Seed data includes 5 doctors, 20 patients, and 10 appointments so the dashboard and pages show data immediately.

---

## Tech stack

| Layer      | Technologies                                      |
|-----------|----------------------------------------------------|
| Frontend  | React 18, Vite, TailwindCSS, Shadcn-style UI, React Router, Axios, react-big-calendar |
| Backend   | Node.js, Express, JWT (auth), Mongoose             |
| Database  | MongoDB 7                                          |
| DevOps    | Docker, Docker Compose, Kubernetes, Terraform (AWS), Ansible, GitHub Actions |
| Monitoring| Prometheus, Grafana                               |

---

## Project structure

```
medops/
├── frontend/                 # React 18 + Vite + Tailwind
├── services/
│   ├── auth-service/         # JWT auth, register/login
│   ├── patient-service/     # CRUD patients
│   ├── doctor-service/      # CRUD doctors
│   └── appointment-service/ # Appointments, double-booking prevention
├── docker/                   # (optional) extra Docker config
├── kubernetes/               # K8s manifests for all services
├── terraform/                # AWS VPC + EKS
├── ansible/                  # Playbooks: Docker, k8s tools, deploy
├── monitoring/               # Prometheus + Grafana config
│   ├── prometheus/
│   └── grafana/
├── scripts/seed/             # Auto seed: admin user, doctors, patients, appointments
├── .github/workflows/        # CI/CD: build images, push Docker Hub, deploy K8s
├── docker-compose.yml
└── README.md
```

---

## Local deployment

### Start everything

```bash
docker compose up --build
```

This starts:

- MongoDB  
- Auth, Patient, Doctor, Appointment services  
- Frontend (Nginx serving built React app)  
- Prometheus (scrapes `/metrics` from each service)  
- Grafana (preconfigured Prometheus datasource and MedOps dashboard)  
- Seed container (runs once: creates admin user, 5 doctors, 20 patients, 10 appointments)

### Stop

```bash
docker compose down
```

### Optional: run without seed

Comment out or remove the `seed` service in `docker-compose.yml` if you do not want automatic seed data.

---

## Backend services

Each service exposes:

- `GET /health` — health check  
- `GET /metrics` — Prometheus metrics (prom-client)

### Auth service (port 3001)

- `POST /auth/register` — body: `{ "email", "password", "name?", "role?" }`  
- `POST /auth/login` — body: `{ "email", "password" }`  
- Uses bcrypt and JWT.

### Patient service (port 3002)

- `POST /patients` — create  
- `GET /patients?page=&limit=&search=` — list with pagination and search  
- `GET /patients/:id`  
- `PUT /patients/:id`  
- `DELETE /patients/:id`  
- Fields: `name`, `age`, `gender`, `contact`, `medicalHistory`.

### Doctor service (port 3003)

- `POST /doctors`, `GET /doctors`, `GET /doctors/:id`, `PUT /doctors/:id`, `DELETE /doctors/:id`  
- `GET /doctors?specialization=` — filter by specialization  
- Fields: `name`, `specialization`, `experience`, `availability`.

### Appointment service (port 3004)

- `POST /appointments` — body: `patientId`, `doctorId`, `date`, `time`, `status?`  
- Prevents double booking (same doctor, date, time).  
- `GET /appointments?date=&doctorId=&patientId=`  
- `DELETE /appointments/:id`  
- Fields: `patientId`, `doctorId`, `date`, `time`, `status`.

---

## Frontend

- **Login:** Email/password; use `admin@medops.local` / `admin123` after seed.  
- **Dashboard:** Totals for patients, doctors, today’s appointments; recent activity table.  
- **Patients:** Search, pagination, add/edit modal, delete.  
- **Doctors:** Cards with specialization filter.  
- **Appointments:** Calendar (react-big-calendar), new appointment modal, delete on event select.

UI is a dark, SaaS-style layout: sidebar, top bar, cards, Tailwind + Lucide icons.

---

## Monitoring

- **Prometheus:** Scrapes `auth-service:3001`, `patient-service:3002`, `doctor-service:3003`, `appointment-service:3004` at `/metrics`.  
- **Grafana:** Datasource Prometheus; dashboard “MedOps Services” with API latency (p95), request rate, and service uptime.

---

## AWS deployment (Terraform)

Terraform provisions:

- VPC, public subnets, Internet Gateway  
- EKS cluster  
- EKS node group (EC2 workers)  
- IAM roles for cluster and nodes  
- Security group for EKS  

### Prerequisites

- AWS CLI configured  
- Terraform >= 1.0  

### Apply

```bash
cd terraform
terraform init
terraform plan
terraform apply
```

After apply, configure `kubectl`:

```bash
aws eks update-kubeconfig --region <region> --name medops-cluster
```

Then deploy the application with Kubernetes manifests (see below).

---

## Kubernetes deployment

Manifests in `kubernetes/` assume images are available (e.g. from Docker Hub or local registry). Update image names in the YAML files if needed (e.g. `medops/auth-service:latest` → `your-registry/medops-auth-service:latest`).

```bash
kubectl apply -f kubernetes/namespace.yaml
kubectl apply -f kubernetes/mongodb-deployment.yaml
kubectl apply -f kubernetes/auth-service.yaml
kubectl apply -f kubernetes/patient-service.yaml
kubectl apply -f kubernetes/doctor-service.yaml
kubectl apply -f kubernetes/appointment-service.yaml
kubectl apply -f kubernetes/frontend.yaml
```

Or in one go:

```bash
kubectl apply -f kubernetes/
```

Frontend service is `LoadBalancer`; get URL with:

```bash
kubectl get svc -n medops frontend
```

---

## Ansible

- **playbook.yml:** Installs Docker (and optionally kubectl) on Debian/Ubuntu.  
- **deploy-containers.yml:** Copies `docker-compose.yml` and runs Docker Compose on the target host.

Usage (example with inventory):

```bash
ansible-playbook -i inventory ansible/playbook.yml
ansible-playbook -i inventory ansible/deploy-containers.yml
```

---

## CI/CD (GitHub Actions)

Workflow `.github/workflows/ci-cd.yml`:

1. **Build and push:** Builds Docker images for auth, patient, doctor, appointment, and frontend; pushes to Docker Hub on push to `main`/`master`.  
2. **Deploy:** On `main`/`master`, runs `kubectl apply -f kubernetes/` (requires kubeconfig in secrets).

**Secrets to set in the repo:**

- `DOCKERHUB_USERNAME` — Docker Hub username  
- `DOCKERHUB_TOKEN` — Docker Hub access token  
- `KUBE_CONFIG` — Base64-encoded kubeconfig for the target cluster (for deploy step)

---

## Validation

Before considering the setup complete, verify:

1. `docker compose up --build` starts without errors.  
2. http://localhost:3000 loads the login page.  
3. Log in with `admin@medops.local` / `admin123`.  
4. Dashboard shows totals and recent activity.  
5. Patients, Doctors, and Appointments pages load and show seed data.  
6. Prometheus (http://localhost:9090) shows targets for the four services.  
7. Grafana (http://localhost:3030) shows the MedOps dashboard with metrics.

All configuration is driven by Docker Compose; no manual `.env` creation is required for the one-command local run.

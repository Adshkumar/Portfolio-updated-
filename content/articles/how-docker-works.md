---
title: "How Docker Works"
description: "Learn Docker from the basics of servers and virtual machines to containers, images, networking, storage, security, and orchestration."
slug: "how-docker-works"
date: "2026-12-03"
tags:
  - Docker
  - Containers
  - Virtual Machines
  - Infrastructure
category: "Infrastructure"
difficulty: "beginner"
published: true
featured: false
author: "Adarsh Kumar"
cover: null
---

Docker solves a deployment problem: an application that works on one computer may fail on another because both environments have different libraries, operating systems, configuration, or runtime versions.

Docker packages the application and its runtime environment into an image. That image can then be used to create containers. Containers behave consistently across development machines and servers.

Before Docker, we need to understand the path that led to it.

## From one server to virtual machines

At the beginning, several applications might run directly on one physical server. Each application used the server's operating system, libraries, CPU, memory, and network.

This created problems:

- One application could consume too many resources.
- A library update could break another application.
- Applications had conflicting runtime or dependency requirements.
- A server had to be replaced or upgraded when applications grew.

A **virtual machine (VM)** solves part of this problem. A VM is a complete virtual computer running on a physical computer.

![Virtual machines and Docker containers use different isolation layers](/articles/images/docker-vm-comparison.svg "Virtual machines versus Docker containers")

Figure: Virtual machines add a guest operating system and hypervisor, while containers share the host kernel and add a runtime-managed process boundary.

A **hypervisor** creates and manages VMs. It gives each VM virtual hardware, such as CPU, memory, disk, and network interfaces.

| Part | Responsibility |
| --- | --- |
| Physical server | Real CPU, memory, disk, and network hardware |
| Host operating system | Runs directly on the physical server |
| Hypervisor | Creates and manages virtual machines |
| Guest operating system | Operating system installed inside a VM |
| Application | Runs inside the guest operating system |

VMs provide strong isolation because every VM runs a guest operating system. However, each VM also has the overhead of a full operating system. It needs disk space, memory, updates, boot time, and a separate runtime environment.

Containers were introduced as a lighter alternative.

## Virtual machines versus containers

Both VMs and containers isolate applications, but they do not isolate the same parts of a system.

| Virtual machine | Docker container |
| --- | --- |
| Virtualizes hardware | Virtualizes the user and process environment |
| Runs a guest operating system | Shares the host operating system kernel |
| Usually boots in minutes | Starts in seconds or less |
| Has a larger disk and memory footprint | Has a smaller runtime footprint |
| Provides stronger operating-system isolation | Provides process-level isolation |
| Managed by a hypervisor | Managed by a container runtime |

A container does not replace a virtual machine in every situation. Containers commonly run inside VMs in cloud environments. The VM provides the machine boundary, while Docker provides application packaging and process isolation.

## What Docker adds

Docker provides tools for:

1. Building an application image.
2. Storing that image.
3. Starting an isolated process from the image.
4. Connecting containers through virtual networks.
5. Keeping persistent data outside a container.
6. Managing container lifecycle and resources.

Docker has three core concepts:

- A **Dockerfile** is a text file containing image build instructions.
- An **image** is a read-only application package.
- A **container** is a running instance of an image.
- A **registry** stores and distributes images.

The main workflow is:

```text
Dockerfile -> docker build -> Image -> docker run -> Container
                                                |
                                                v
                                             Registry
                                       (pull or push images)
```

For example:

```text
docker build -t my-api:v1 .
docker run --rm -p 8080:3000 my-api:v1
```

The first command creates an image named `my-api:v1`. The second creates a container from that image and maps host port 8080 to container port 3000.

## How Docker is built internally

Docker uses a client-server architecture:

![Docker CLI requests pass through the Docker API, daemon, containerd, and OCI runtime to the Linux kernel](/articles/images/docker-request-lifecycle.svg "Docker architecture and request lifecycle")

Figure: The Docker CLI and API are user-facing components. The daemon, containerd, and OCI runtime coordinate container lifecycle, then the runtime configures kernel isolation and starts the process.

- The **Docker CLI** receives commands such as `docker run`.
- The **Docker daemon** manages images, containers, networks, volumes, and requests.
- **containerd** manages container lifecycle operations.
- **runc** creates the process and configures kernel isolation.
- The **Linux kernel** provides namespaces, cgroups, networking, and filesystem features.

Docker Desktop adds a lightweight Linux environment when Docker is used on Windows or macOS.

## Dockerfile and image

A Dockerfile is the recipe used to build an image. Example:

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
EXPOSE 3000
CMD ["node", "src/server.js"]
```

Each instruction describes how to construct the final filesystem:

| Instruction | Purpose |
| --- | --- |
| `FROM` | Select a base image |
| `WORKDIR` | Set the working directory |
| `COPY` | Copy files into the image |
| `RUN` | Execute a command while building |
| `EXPOSE` | Document the application's listening port |
| `CMD` | Define the default container process |

`EXPOSE` does not publish a network port. Publishing is done with `docker run -p` or Compose.

## How image layers work

An image is composed of ordered read-only layers. Each build step can add a layer.

```text
Application source layer
Installed dependency layer
Alpine Linux packages
Base operating filesystem
```

Docker can cache and reuse layers. If an instruction and its inputs have not changed, Docker may reuse the previous layer instead of rebuilding it.

Place frequently changed files after stable instructions:

```dockerfile
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
```

Changing source code does not reinstall dependencies. Changing `package.json` invalidates the dependency layer and later layers.

When pulling an image, Docker downloads only missing layers. Multiple images can share the same base layer. This saves storage and network bandwidth.

## How containers work

Creating a container adds a writable layer on top of the image:

![Read-only Docker image layers are covered by a container writable layer and can use separate volume or bind storage](/articles/images/docker-image-layers.svg "Docker image and container filesystem layers")

Figure: The container filesystem is built from read-only image layers plus a top writable layer. Docker volumes and bind mounts are separate storage paths that survive container removal.

This uses copy-on-write behavior:

- Reading an unchanged file uses the image layer.
- Changing an existing file copies it into the writable layer.
- The original image remains unchanged.
- Removing the container removes its writable layer.

Docker combines several Linux kernel mechanisms to isolate and control the container.

### Namespaces

Namespaces control what a process can see.

| Namespace | Isolation |
| --- | --- |
| PID | Process IDs visible inside the container |
| Network | Network interfaces and routes |
| Mount | Filesystem mounts |
| UTS | Hostname |
| IPC | Inter-process communication |
| Cgroup | Control-group view |

A container process can appear to be PID 1 inside the container even though the host kernel has other processes and assigns it a different host PID.

### Control groups

Control groups, or **cgroups**, limit and account for resources.

They can limit:

- CPU usage
- Memory usage
- Process count
- Disk I/O
- Network accounting

Example:

```text
docker run -d --memory=512m --cpus=1 my-api:v1
```

This limits the container to 512 MB of memory and roughly one CPU core.

### Other kernel controls

Docker can also use:

- **Linux capabilities** to remove privileged operations.
- **Seccomp** to restrict system calls.
- **Read-only mounts** to prevent some filesystem changes.
- **No-new-privileges** settings to prevent gaining additional rights.

These controls make containers safer, but they do not turn containers into virtual machines.

## Container lifecycle

A container goes through several states:

```text
created -> running -> stopped -> removed
```

Useful commands:

```text
docker ps
docker ps -a
docker logs <container>
docker exec -it <container> sh
docker stop <container>
docker start <container>
docker rm <container>
```

The container's main process controls its lifecycle. If that process exits, the container normally stops.

Logs should normally be written to standard output or standard error. Docker and external log collectors can then read and forward them.

## Docker networking

Containers need virtual networks to communicate.

A default bridge network lets containers communicate by internal IP. A user-defined bridge network also provides DNS name resolution.

```text
docker network create appnet
docker run -d --name database --network appnet postgres:16
docker run -d --name api --network appnet -p 8080:3000 my-api:v1
```

The API container can use `database` as the hostname:

```text
database:5432
```

Docker network modes include:

| Network mode | Purpose |
| --- | --- |
| Bridge | Communication between containers on one host |
| Host | Use the host network directly |
| None | No network connection |
| Overlay | Communication across multiple hosts |

Port publishing creates a route from the host to the container:

```text
Host browser -> 8080 -> Container port 3000
```

Container-to-container traffic on the same network does not require a published host port.

## Persistent storage

Container writable layers are not permanent. Removing a container removes its writable-layer changes.

Docker volumes preserve data outside containers:

```text
docker volume create app-data
docker run -d --name database \
  -v app-data:/var/lib/postgresql/data \
  postgres:16
```

Bind mounts map a specific host path into a container:

```text
docker run -v ./src:/app/src my-api:v1
```

| Storage type | Use |
| --- | --- |
| Writable container layer | Temporary runtime changes |
| Docker volume | Managed persistent data |
| Bind mount | Host files or development source |
| tmpfs | Memory-only temporary data |

Volumes are useful for databases, uploads, and state. Backups, permissions, and restore tests are still required.

## Registries

A registry stores and distributes images. Docker Hub is a public registry, while organizations may use private registries.

An image reference identifies an image and tag:

```text
registry/repository/image:tag
```

Example:

```text
docker pull nginx:1.27
docker push registry.example.com/team/api:v1
```

A tag such as `latest` can move to a newer image. For production, pin an image version or digest so deployments use a known artifact.

## Docker Compose

Docker Compose describes several containers and their relationships in one YAML file.

```yaml
services:
  api:
    build: .
    ports:
      - "8080:3000"
    depends_on:
      - db

  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: example
```

```text
docker compose up -d
docker compose ps
docker compose logs -f api
docker compose down
```

Compose is best for a local or single-host application. `depends_on` starts services in dependency order, but it does not guarantee that a database is ready. Application startup logic or health checks should handle readiness.

## Security and resource limits

Because containers share the host kernel, secure configuration matters:

- Run as a non-root user.
- Pin image versions or digests.
- Set CPU and memory limits.
- Avoid privileged containers.
- Mount only required volumes.
- Scan images for vulnerabilities.
- Rebuild images when operating-system or runtime packages change.
- Keep secrets out of Dockerfiles and image layers.
- Protect the Docker daemon and its socket.

Example:

```text
docker run -d \
  --memory=512m \
  --cpus=1 \
  --read-only \
  --user 10001:10001 \
  -p 8080:3000 my-api:v1
```

Docker isolation is not a guarantee that every application is safe. Kernel vulnerabilities, privileged containers, and exposed daemon access can affect the host.

## Orchestration

Docker packages and runs containers. At larger scale, another system is needed to manage many containers across many machines.

Docker Swarm provides native Docker orchestration. Kubernetes is another major orchestration platform.

Orchestrators provide:

- Scheduling containers on servers
- Restarting failed containers
- Scaling replicas
- Rolling updates
- Service discovery
- Health checks
- Secret and configuration management
- Network recovery

These tools also add operational complexity. Docker remains the image and container runtime foundation, while orchestration manages the cluster around it.

## A basic debugging flow

When a container fails:

1. Run `docker ps -a`.
2. Read `docker logs <container>`.
3. Run `docker inspect <container>`.
4. Check network names and port mappings.
5. Check dependencies and readiness.
6. Use `docker stats` to inspect memory and CPU.
7. Rebuild and run the image on a clean host.

If a container starts but the application fails, inspect it with:

```text
docker exec -it <container> sh
```

Minimal or distroless images may not contain a shell.

## Key takeaways

- Physical servers run applications directly on the host operating system.
- VMs use a hypervisor to create complete virtual computers with guest operating systems.
- Containers share the host kernel and isolate processes with kernel features.
- A Dockerfile builds a layered image.
- A container adds a writable layer to an immutable image.
- Namespaces isolate views, cgroups limit resources, and an OCI runtime starts the process.
- Docker networks connect containers, while volumes preserve persistent data.
- Orchestration manages containers at scale, but Docker does not replace backups, monitoring, or security operations.

## References

- [Docker: Get Started](https://docs.docker.com/get-started/) — introduces images, containers, and the basic Docker workflow.
- [Docker: Dockerfile Reference](https://docs.docker.com/reference/dockerfile/) — documents instructions used to build container images.
- [Docker: Container Networking](https://docs.docker.com/engine/network/) — explains Docker network drivers and container connectivity.
- [Docker: Volumes](https://docs.docker.com/engine/storage/volumes/) — describes persistent storage managed separately from a container's writable layer.
- [Open Container Initiative: Specifications](https://opencontainers.org/release/) — provides the image, runtime, and distribution specifications used across container tools.

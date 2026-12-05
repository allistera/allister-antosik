---
title: "AI Training in Kubernetes"
description: "A practical SRE guide to training AI models on Kubernetes: GPU scheduling, distributed workers, checkpoints, observability, recovery and cost control."
pubDate: 2026-12-05
tags: ["Kubernetes", "AI"]
draft: false
---

A training pod can be `Running` while doing no useful work. A Job can be `Complete` and leave you with a model you should not deploy.

That is the distinction I care about when looking at AI on Kubernetes. The scheduler can put a process on a GPU. It cannot tell you whether the model is learning, whether the latest checkpoint is recoverable, or whether the result is any good.

Much of the platform work is familiar: containers, storage, networking, observability and recovery. Training adds expensive hardware, large datasets and workers that need to make progress together, sometimes for hours or days. Losing a pod is inconvenient. Losing three days of training because nobody tested checkpoint restoration is a different problem.

The short version: start with the smallest training job that meets the requirement, make progress observable, and prove recovery before adding more GPUs.

## 1. What Kubernetes does in an AI platform

Kubernetes handles the infrastructure around the model: scheduling containers, allocating resources, connecting workloads and mounting storage. That is useful, but it is not the training process.

The learning happens inside the container. A framework such as [PyTorch](https://pytorch.org/) loads the model and data, runs calculations on CPUs or GPUs, and updates the model’s parameters. Keep those responsibilities separate when debugging: a healthy scheduler does not imply a healthy training run.

A typical training workflow looks like this:

<p><img src="/blog/ai-within-kubernetes-training-workflow.svg" alt="Training data is prepared and combined with a base model in a Kubernetes training job. The job saves checkpoints and sends its model through evaluation, registration and inference." width="800" height="1000" loading="lazy" decoding="async" /></p>

Each stage has a distinct purpose:

1. **Prepare the data.** Clean, label and version the dataset.
2. **Run training.** Start one or more containers with the required compute resources.
3. **Save progress.** Write checkpoints to durable storage during the run.
4. **Evaluate the model.** Test the output against data held back from training.
5. **Register and deploy.** Version an approved model and make it available for inference.

A successful Job tells you that the process exited successfully. Model quality needs a separate check. Do not turn a green Kubernetes status into an automatic production approval.

## 2. How a model learns

A model contains parameters, usually called *weights*. Training repeatedly adjusts them against examples. There is no Kubernetes-specific learning mechanism here; this is the same work the framework would do outside the cluster.

Consider a model being trained to classify the severity of an incident:

```text
Incident:
"Payment API is returning errors for most customers"

Expected classification:
SEV1

Model prediction:
SEV2
```

The training process compares the prediction with the expected answer and calculates an error, known as the **loss**. It then determines how the model’s parameters contributed to that error and uses an **optimiser** to adjust them.

This process repeats across many examples:

```text
Load a batch of examples
        ↓
Generate predictions
        ↓
Calculate loss
        ↓
Calculate gradients
        ↓
Update model parameters
        ↓
Repeat
```

These are the terms worth knowing before looking at the infrastructure:

| Term | Meaning |
|---|---|
| **Batch** | A group of examples processed together |
| **Training step** | Usually one update of the model’s parameters |
| **Epoch** | One pass over the training dataset |
| **Loss** | A measure of error according to the training objective |
| **Learning rate** | A setting that influences the size of parameter updates |
| **Checkpoint** | Saved training state used to resume or inspect a run |
| **Validation** | Evaluation against data held back from training |

Loss tells you how the model is doing against its training objective. It does not prove that the model will handle a new incident correctly. Keep evaluation data separate rather than treating a downward graph as a release gate.

## 3. Training, fine-tuning and inference

Before choosing an operator or a GPU instance type, be clear about which workload you are running. Training, fine-tuning and inference have different lifecycles.

### Training from scratch

Training from scratch starts with a model whose parameters have not yet learned the intended task. It can require substantial datasets, compute capacity and engineering effort.

A large foundation model may need many GPUs working together for a long time. I would not start there unless there is a clear requirement that an existing model cannot meet.

### Fine-tuning

Fine-tuning starts with an existing model and trains it further for a particular task or behaviour.

For example, an organisation could adapt a model to classify incidents or follow a specific response format. Fine-tuning can be much smaller than training from scratch, although its resource requirements depend on the model and method.

### Inference

Inference uses a trained model to produce an answer or prediction. A deployed incident classifier receiving a new incident description is performing inference.

Training is generally a finite workload, making Kubernetes Jobs or training operators a natural fit. Inference is often a long-running service, commonly deployed using a Deployment or a model-serving platform.

## 4. Preparing a training workload

The useful starting point is not an operator. It is a versioned dataset, a training script and a container that can run it.

### A dataset

The dataset should be cleaned, labelled where necessary, and split into appropriate sets:

- **Training data** adjusts the model’s parameters.
- **Validation data** helps assess the model during development.
- **Test data** provides a separate final evaluation.

The split matters as much as the labels. Put near-identical records from the same incident into both training and test sets, and you can get convincing results from a model that is mostly recognising incidents it has already seen.

For an incident classifier, it may also be useful to hold back newer incidents to assess how the model performs on more recent patterns.

### A model and training script

The script loads a model, reads the dataset and runs the training loop. In simplified form, it might look like this:

```python
model = load_base_model()
optimizer = create_optimizer(model)

training_data = load_training_data()
validation_data = load_validation_data()

for epoch in range(number_of_epochs):
    model.train()

    for batch in training_data:
        predictions = model(batch.inputs)

        loss = calculate_loss(
            predictions,
            batch.expected_outputs,
        )

        optimizer.zero_grad()
        loss.backward()
        optimizer.step()

    metrics = evaluate(model, validation_data)

    save_checkpoint(
        model=model,
        optimizer=optimizer,
        epoch=epoch,
        metrics=metrics,
    )

save_final_model(model)
```

This is pseudocode, not a runnable trainer. The real script still needs device placement, data loading, batching, checkpoint recovery, error handling and metrics. Kubernetes supplies none of that automatically.

### A container image

The training code is packaged into a container image alongside its dependencies, which might include Python, PyTorch and model-specific libraries.

Large datasets and model outputs are normally kept outside the image. The job accesses them through mounted storage, object storage or another data service.

## 5. Running a training job on Kubernetes

If the workload fits on one GPU, start with a standard [Kubernetes Job](https://kubernetes.io/docs/concepts/workloads/controllers/job/). A distributed training operator is not a prerequisite for running Python on a GPU.

The manifest below shows the workload shape, not a ready-made training application. The image and script are placeholders. The cluster needs GPU support, a node labelled `workload-type=gpu-training`, and both persistent volume claims in the `ml-training` namespace.

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: incident-classifier-training
  namespace: ml-training

spec:
  backoffLimit: 2

  template:
    metadata:
      labels:
        app: incident-classifier-training

    spec:
      restartPolicy: Never

      nodeSelector:
        workload-type: gpu-training

      containers:
        - name: trainer
          image: registry.example.com/ml/incident-trainer:1.0.0

          command:
            - python
            - /app/train.py

          args:
            - "--dataset"
            - "/data/train.jsonl"
            - "--output"
            - "/output"

          resources:
            requests:
              cpu: "4"
              memory: "16Gi"

            limits:
              memory: "32Gi"
              nvidia.com/gpu: 1

          volumeMounts:
            - name: training-data
              mountPath: /data
              readOnly: true

            - name: model-output
              mountPath: /output

      volumes:
        - name: training-data
          persistentVolumeClaim:
            claimName: incident-training-data

        - name: model-output
          persistentVolumeClaim:
            claimName: incident-model-output
```

The Job can be submitted and inspected using familiar commands:

```bash
kubectl create namespace ml-training --dry-run=client -o yaml | kubectl apply -f -

kubectl apply -f training-job.yaml

kubectl get jobs -n ml-training

kubectl get pods -n ml-training

kubectl logs -n ml-training job/incident-classifier-training -f
```

Once submitted, the Job controller creates a pod. The scheduler looks for a node matching the selector with enough available CPU, memory and GPU capacity. Once the pod starts, the Python process performs training and writes its output to the mounted storage.

`backoffLimit: 2` gives the Job a retry budget. It does not give the application a recovery mechanism. A replacement pod starts training from a checkpoint only if the script finds and restores one. Otherwise, the retry just starts an expensive experiment again.

## 6. Providing GPUs to training pods

GPUs are useful for the parallel numerical work involved in training. Kubernetes needs a way to expose that hardware to pods. For an NVIDIA setup, the usual pieces are:

1. A compatible GPU and host driver.
2. Container runtime support for GPU access.
3. A device plugin that advertises GPU resources to Kubernetes.
4. A pod that requests the advertised resource.

The pod can then request a GPU using a resource such as:

```yaml
resources:
  limits:
    nvidia.com/gpu: 1
```

That resource tells the scheduler to allocate a GPU. It does not tell it whether the model fits in GPU memory or whether the training configuration will be fast enough. See the [Kubernetes GPU scheduling documentation](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/) for the cluster-side setup.

GPU memory is an especially important constraint. Training needs memory for more than model weights: it also needs space for gradients, optimiser state, intermediate activations and other runtime data. A model that fits on a GPU for inference may therefore require more memory to train.

### Why a training pod may remain pending

Common causes include:

- No GPU nodes are available.
- All GPUs are already allocated.
- The device plugin is missing or unhealthy.
- The pod’s node selector does not match a suitable node.
- Node taints prevent scheduling.
- Cloud quotas or GPU instance availability prevent new capacity from starting.

Start with the pod events rather than changing the training script:

```bash
kubectl describe pod <pod-name> -n ml-training
```

For mixed workloads, separate training, inference and general application node pools where the isolation is useful. It makes capacity ownership clearer and avoids treating every service as a potential consumer of expensive GPU nodes.

## 7. Data, storage and checkpoints

Training containers need access to datasets and somewhere durable to write results. Common choices include cloud object storage, persistent volumes, shared filesystems and local NVMe used as temporary scratch space.

A cloud-based workflow might look like this:

```text
Object storage
    ↓
Training dataset is downloaded or streamed
    ↓
Training container processes batches
    ↓
Checkpoints are written during training
    ↓
Final model is saved to durable storage
```

Workload identity can provide the pod with controlled access to cloud storage without embedding long-lived credentials in the container image.

### Why checkpoints matter

A checkpoint saves training state so a run can be restored after interruption. Depending on the framework, that state may include model weights, optimiser state, the current training step and other information needed to resume.

For example:

```text
Step 1,000  → checkpoint saved
Step 2,000  → checkpoint saved
Step 3,000  → checkpoint saved
Step 3,500  → node fails
Restart     → restore checkpoint from step 3,000
```

Assuming the checkpoint is usable, the lost progress is approximately the work performed since the last save.

Checkpoint frequency is a trade-off. Frequent saves reduce the amount of work lost after a failure, but consume more storage bandwidth and can slow the training run. Infrequent saves reduce that overhead but increase the potential recovery cost.

Test restoration, not just checkpoint creation. A file appearing in a bucket is not proof that the next worker can resume from it. This is the same rule I would apply to a database backup.

## 8. Training across multiple GPUs

Some models or datasets require more than one GPU. Multiple GPUs can be used in different ways.

### Data parallelism

With data parallelism, each GPU has a copy of the model and processes a different batch of examples:

```text
GPU 1 → batch A
GPU 2 → batch B
GPU 3 → batch C
GPU 4 → batch D
```

The workers synchronise their gradients so their model replicas can be updated consistently.

This is useful when the model fits on each GPU but the team wants to process more data in parallel. PyTorch’s `DistributedDataParallel` is one mechanism for this style of training.

### Model parallelism

With model parallelism, different parts of the model are placed on different GPUs. This can be useful when the whole model cannot fit on one device.

### Sharded training

Sharded approaches distribute portions of model parameters, gradients and optimiser state across devices. Technologies such as PyTorch FSDP and DeepSpeed provide ways to reduce the memory burden on individual GPUs.

Adding `nvidia.com/gpu: 4` to a manifest does not make the script distributed. The framework and code still have to use those devices and coordinate the work.

## 9. Distributed training across Kubernetes nodes

Larger workloads may use GPUs spread across multiple nodes. In that case, worker processes need to discover one another, initialise communications, divide the data and coordinate their work.

<p><img src="/blog/ai-within-kubernetes-distributed-training.svg" alt="A distributed training job coordinates three worker pods, each using GPUs on its own node. The workers communicate with one another during training." width="800" height="640" loading="lazy" decoding="async" /></p>

A distributed job introduces concerns beyond those of a single pod:

- Workers need stable identities and configuration.
- Training processes need to rendezvous and communicate.
- Storage must support the required throughput.
- Slow workers can delay the rest of a synchronised job.
- A worker failure may require the group to restart.
- Checkpoints must be written and restored correctly across workers.

At this point, the network is part of the training path. If GPUs spend their time waiting for data or gradient synchronisation, adding more of them can mostly give you a larger bill. Measure communication and data-loading time before buying more compute.

## 10. Where Kubeflow Trainer fits

[Kubeflow Trainer](https://www.kubeflow.org/docs/components/trainer/) manages training and fine-tuning workloads on Kubernetes, including distributed jobs. Its job is to arrange the training processes, not to replace the framework doing the learning.

It provides abstractions for describing training workloads and works with runtimes that configure the underlying processes. For PyTorch workloads, for example, it can use `torchrun` to launch distributed training processes.

Conceptually:

```text
Describe the training workload
              ↓
Trainer configures the Kubernetes workloads
              ↓
Kubernetes schedules the pods
              ↓
The training framework performs the learning
              ↓
Checkpoints and outputs are saved
```

Use documentation for the Trainer version actually installed in the cluster. Copying a manifest from a different API generation is an avoidable way to spend an afternoon debugging the wrong thing.

Other tools may address different parts of the platform: PyTorch performs training, MLflow can track experiments and model versions, and workload managers such as Kueue or Volcano can help organise access to shared capacity.

## 11. Queueing and scheduling expensive workloads

Distributed training jobs often need a group of resources before they can make progress. Suppose a job requires eight GPUs but only six are available. Starting a portion of the workers may leave allocated GPUs waiting while the job cannot proceed.

A scheduling approach called **gang scheduling** aims to allocate a required group of workers together, or leave the workload waiting until sufficient capacity is available.

For a shared AI platform, scheduling policies may also include:

- GPU quotas per team.
- Job priorities.
- Queues for scarce hardware.
- Maximum run durations.
- Rules for using high-cost GPU types.
- Pre-emption policies where appropriate.

Make these policies explicit before multiple teams share the pool. Otherwise, the scheduling policy becomes whoever submits the most work first.

## 12. Monitoring training as an SRE

Pod health is necessary, but it is not the service-level view of a training run. I would separate the dashboard into infrastructure health, training progress and model quality. They answer different questions.

### Infrastructure signals

Useful metrics include:

- GPU utilisation and memory usage.
- CPU and memory usage.
- Node health and hardware errors.
- Storage throughput and latency.
- Network throughput.
- Pending pods and scheduling failures.
- Pod restarts.

### Training signals

The training application should expose or record metrics such as:

- Training and validation loss.
- Steps completed.
- Time per step.
- Samples or tokens processed per second.
- Learning rate.
- Time since the last successful checkpoint.
- Checkpoint duration.
- Worker failures and restarts.

### Model quality signals

The right quality metrics depend on the use case. An incident classifier might track precision, recall and the false-negative rate for severe incidents.

Overall accuracy alone could be misleading. If SEV1 incidents are uncommon, a model might achieve high accuracy while still missing too many incidents that need urgent attention.

### Operational alerts

| Alert | What it could indicate |
|---|---|
| Training job pending too long | Insufficient GPU capacity or a scheduling issue |
| No training progress | A stalled process, deadlock or data bottleneck |
| Low GPU utilisation | Slow data loading, communication overhead or an inactive training phase |
| Checkpoint older than expected | A failed or stalled checkpoint process |
| Repeated worker restarts | Application errors, memory exhaustion or node instability |
| Run exceeds its GPU-hour budget | Misconfiguration or an unexpectedly long experiment |

Set thresholds for the phase of the workload. Low GPU utilisation while initially loading data can be normal. The same signal halfway through a compute-heavy training run needs an explanation. Alerting on a single utilisation threshold for the whole job is likely to create noise.

## 13. Recovering from failures

Kubernetes can restart containers and reschedule pods, but that is only part of recovery. The training framework and application must restore the state needed to continue the run.

For distributed training, a failure might follow this path:

```text
GPU node fails
    ↓
A training worker becomes unavailable
    ↓
The controller or framework detects the failure
    ↓
Workers restart or are rescheduled
    ↓
The training application restores a checkpoint
    ↓
Training continues
```

Check what the chosen framework and controller actually do here. Some failures restart the entire worker group. A retry policy that looks reasonable for one pod can be expensive when it restarts every worker.

A useful resilience test plan includes:

- Terminating a worker pod.
- Losing a GPU node.
- Interrupting a checkpoint write.
- Making the most recent checkpoint unavailable.
- Temporarily restricting storage access.
- Interrupting spot capacity.
- Introducing a slow worker.

Do not leave out the slow-worker case. All the pods can remain alive while one worker holds up the rest. A dashboard full of green pods will not catch that; a progress or step-duration signal will.

## 14. Controlling training cost

GPU capacity can be expensive, especially for long distributed runs. A simple estimate is:

```text
Training cost ≈ GPU node hourly cost × number of nodes × runtime
```

For example, four hypothetical nodes costing £4 per hour each, running for ten hours, would cost approximately £160 for compute. Storage, networking and other charges would be additional.

Ways to keep costs under control include:

- Starting with a smaller model or a simpler approach.
- Fine-tuning an existing model where appropriate.
- Setting quotas and maximum run durations.
- Tracking GPU hours per experiment and team.
- Investigating data-loading and network bottlenecks.
- Using interruption-tolerant capacity when checkpoint recovery has been tested.
- Avoiding partial allocations that leave distributed workers idle.

The target is not a GPU utilisation graph pinned at 100%. It is a model that meets the requirement, produced within an acceptable budget, with a recovery path that works.

## 15. From training to production

After a training job completes, its output still needs to be evaluated and managed. A production workflow might:

1. Save the model and supporting files to durable storage.
2. Record the code, dataset and configuration versions used.
3. Evaluate the model against held-out examples.
4. Compare it with the current production version.
5. Register an approved model artefact.
6. Deploy it to an inference runtime.
7. Roll it out gradually where appropriate.
8. Monitor latency, errors and model performance.
9. Roll back if the new version underperforms.

For an incident assistant or classifier, watch the outcomes as well as the model server. Low latency and a healthy HTTP response tell you very little if the classifier keeps missing severe incidents.

My starting point would be one GPU, one versioned dataset and one training job with a tested restore path. Add distributed training when the workload needs it, and an operator when it removes coordination work you would otherwise have to own.

Kubernetes can restart the process. The platform still has to prove that the work is worth restarting, that progress survives the failure, and that the model at the end is fit to use.

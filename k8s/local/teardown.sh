#!/bin/bash
echo "=== Tearing down AVS Bank from Kubernetes ==="
kubectl delete namespace avs-bank --ignore-not-found
echo "Done. All resources in namespace 'avs-bank' have been removed."

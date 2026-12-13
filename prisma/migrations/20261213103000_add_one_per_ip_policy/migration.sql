-- Allow form owners to restrict submissions to one response per IP/network.
ALTER TYPE "ResponsePolicy" ADD VALUE 'ONE_PER_IP';

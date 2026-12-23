import type { APIRoute } from "astro";
import { proxyFormSubmission } from "@/lib/form-submissions";

export const prerender = false;

export const POST: APIRoute = ({ request }) => proxyFormSubmission(request);

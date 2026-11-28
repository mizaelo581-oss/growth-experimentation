import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/experimentos")({ component: () => <Outlet /> });

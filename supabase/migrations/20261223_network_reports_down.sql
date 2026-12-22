-- Undo 20261223_network_reports.sql. This deletes every SIM report.
drop function if exists public.report_network(text, text, text);
drop function if exists public.network_summary(text);
drop table if exists public.network_reports;

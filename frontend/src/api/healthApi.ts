interface HealthCheckResponse {
    status: string;
}
export async function checkHealth(): Promise<HealthCheckResponse> {
    const response = await fetch('http://localhost:8080/api/health');
    if (!response.ok) {
        throw new Error(`Health check failed with status: ${response.status}`);
    }
    const data: HealthCheckResponse = await response.json();
    return data;
}
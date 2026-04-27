using System.Text;
using System.Text.Json;
using MastitisAPI.Models.DTOs;

namespace MastitisAPI.Services;

public interface IMLService
{
    Task<PredictionResponseDto?> PredictAsync(PredictionRequestDto request);
    Task<BatchPredictionResponseDto?> PredictBatchAsync(BatchPredictionRequestDto request);
}

public class MLService(HttpClient httpClient, ILogger<MLService> logger) : IMLService
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy        = JsonNamingPolicy.SnakeCaseLower,
        PropertyNameCaseInsensitive = true,
    };

    public async Task<PredictionResponseDto?> PredictAsync(PredictionRequestDto request)
    {
        try
        {
            var json    = JsonSerializer.Serialize(request, JsonOpts);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await httpClient.PostAsync("/predict", content);
            response.EnsureSuccessStatusCode();

            var body   = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<PredictionResponseDto>(body, JsonOpts);
            return result;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "ML servisine bağlanılamadı.");
            return null;
        }
    }

    public async Task<BatchPredictionResponseDto?> PredictBatchAsync(BatchPredictionRequestDto request)
    {
        try
        {
            var json     = JsonSerializer.Serialize(request, JsonOpts);
            var content  = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await httpClient.PostAsync("/predict/batch", content);
            response.EnsureSuccessStatusCode();

            var body   = await response.Content.ReadAsStringAsync();
            return JsonSerializer.Deserialize<BatchPredictionResponseDto>(body, JsonOpts);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Toplu tahmin hatası.");
            return null;
        }
    }
}

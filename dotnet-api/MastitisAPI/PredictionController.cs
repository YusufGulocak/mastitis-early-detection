using Microsoft.AspNetCore.Mvc;
using MastitisAPI.Models.DTOs;
using MastitisAPI.Services;

namespace MastitisAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PredictionController(IPredictionService predictionService) : ControllerBase
{
    /// <summary>Tek hayvan için mastitis tahmini yap ve kaydet.</summary>
    [HttpPost("{animalId}")]
    public async Task<ActionResult<PredictionResponseDto>> Predict(
        int animalId, [FromBody] PredictionRequestDto dto)
    {
        var result = await predictionService.PredictAndSaveAsync(animalId, dto);
        if (result is null)
            return StatusCode(503, "ML servisi şu anda kullanılamıyor.");
        return Ok(result);
    }

    /// <summary>Hayvanın tahmin geçmişini getir.</summary>
    [HttpGet("{animalId}/history")]
    public async Task<ActionResult<List<PredictionResponseDto>>> GetHistory(
        int animalId, [FromQuery] int days = 30)
    {
        var history = await predictionService.GetHistoryAsync(animalId, days);
        return Ok(history);
    }

    /// <summary>Dashboard özet istatistikleri.</summary>
    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardSummaryDto>> GetDashboard()
    {
        var summary = await predictionService.GetDashboardSummaryAsync();
        return Ok(summary);
    }
}

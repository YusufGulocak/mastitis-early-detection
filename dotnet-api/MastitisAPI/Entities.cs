namespace MastitisAPI.Models;

public class Animal
{
    public int Id { get; set; }
    public string TagNo { get; set; } = string.Empty;       // Küpe no
    public string Breed { get; set; } = string.Empty;       // Irk
    public int BirthYear { get; set; }
    public int LactationNumber { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;

    public ICollection<MilkMeasurement> Measurements { get; set; } = [];
    public ICollection<PredictionLog> Predictions { get; set; } = [];
}

public class MilkMeasurement
{
    public int Id { get; set; }
    public int AnimalId { get; set; }
    public Animal Animal { get; set; } = null!;

    public DateTime MeasuredAt { get; set; }
    public float SomaticCellCount { get; set; }
    public float MilkConductivity { get; set; }
    public float MilkTemperature { get; set; }
    public float MilkPh { get; set; }
    public float MilkYield { get; set; }
    public int Clotting { get; set; }
    public int DaysInMilk { get; set; }
}

public enum RiskLevel { Low, Medium, High }

public class PredictionLog
{
    public int Id { get; set; }
    public int AnimalId { get; set; }
    public Animal Animal { get; set; } = null!;

    public DateTime PredictedAt { get; set; } = DateTime.UtcNow;
    public float MastitisProbability { get; set; }
    public RiskLevel RiskLevel { get; set; }
    public string Recommendation { get; set; } = string.Empty;
    public string ModelVersion { get; set; } = string.Empty;
    public bool AlertSent { get; set; } = false;
}

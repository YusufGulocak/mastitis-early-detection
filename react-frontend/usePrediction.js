import { useState, useCallback } from "react";
import { predict, getPredHistory } from "../services/api";

export function usePrediction() {
  const [result,  setResult]  = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const runPrediction = useCallback(async (animalId, formData) => {
    setLoading(true);
    setError(null);
    try {
      const res = await predict(animalId, formData);
      setResult(res);
      return res;
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (animalId, days = 30) => {
    try {
      const data = await getPredHistory(animalId, days);
      setHistory(data);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  return { result, history, loading, error, runPrediction, loadHistory };
}

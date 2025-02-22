package com.mirror.correlation;

import org.apache.commons.math3.distribution.TDistribution;
import org.apache.commons.math3.stat.correlation.PearsonsCorrelation;
import org.springframework.stereotype.Component;

@Component
public class PearsonCalculator {

    public static class CorrelationResult {
        public final double r;
        public final double pValue;
        public final boolean isValid;

        public CorrelationResult(double r, double pValue, boolean isValid) {
            this.r = r;
            this.pValue = pValue;
            this.isValid = isValid;
        }
    }

    public CorrelationResult calculate(double[] x, double[] y) {
        if (x == null || y == null || x.length < 3 || y.length < 3 || x.length != y.length) {
            return new CorrelationResult(0.0, 1.0, false);
        }

        // Check if arrays have variance (all values identical means variance = 0, which makes correlation undefined)
        double varianceX = getVariance(x);
        double varianceY = getVariance(y);
        if (varianceX == 0.0 || varianceY == 0.0) {
            return new CorrelationResult(0.0, 1.0, false);
        }

        try {
            double r = new PearsonsCorrelation().correlation(x, y);
            if (Double.isNaN(r)) {
                return new CorrelationResult(0.0, 1.0, false);
            }
            int n = x.length;
            double pValue = calculatePValue(r, n);
            return new CorrelationResult(r, pValue, true);
        } catch (Exception e) {
            return new CorrelationResult(0.0, 1.0, false);
        }
    }

    private double calculatePValue(double r, int n) {
        if (n <= 2) return 1.0;
        if (Math.abs(r) >= 1.0) return 0.0;
        double t = r * Math.sqrt((n - 2) / (1.0 - r * r));
        TDistribution tDist = new TDistribution(n - 2);
        return 2.0 * (1.0 - tDist.cumulativeProbability(Math.abs(t)));
    }

    private double getVariance(double[] array) {
        int n = array.length;
        if (n == 0) return 0.0;
        double sum = 0;
        for (double val : array) {
            sum += val;
        }
        double mean = sum / n;
        double sumSqDiff = 0;
        for (double val : array) {
            sumSqDiff += (val - mean) * (val - mean);
        }
        return sumSqDiff / n;
    }
}
// minor tweak: update verification rules and configs

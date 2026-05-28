export enum CircuitState {
    CLOSED,
    OPEN,
    HALF_OPEN
}

export class CircuitBreaker {
    private state: CircuitState = CircuitState.CLOSED;
    private failureCount: number = 0;
    private lastStateChange: number = Date.now();

    private readonly failureThreshold: number = 5;
    private readonly recoveryTimeout: number = 30000;

    async execute<T>(action: () => Promise<T>, fallback: () => T): Promise<T> {
        this.evaluateState();

        if (this.state === CircuitState.OPEN) {
            console.warn('⚠️ [Circuit Breaker: OPEN] Serving fallback content instantly.');
            return fallback();
        }

        try {
            const result = await action();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            console.error(`💥 [Circuit Breaker Tracker] Failure logged. Count: ${this.failureCount}/5`);
            return fallback();
        }
    }

    private evaluateState() {
        if (this.state === CircuitState.OPEN && (Date.now() - this.lastStateChange) > this.recoveryTimeout) {
            this.state = CircuitState.HALF_OPEN;
            console.log('🔄 [Circuit Breaker: HALF_OPEN] Testing downstream dependency health...');
        }
    }

    private onSuccess() {
        this.failureCount = 0;
        this.state = CircuitState.CLOSED;
    }

    private onFailure() {
        this.failureCount++;
        if (this.failureCount >= this.failureThreshold) {
            this.state = CircuitState.OPEN;
            this.lastStateChange = Date.now();
            console.error('🚨 [Circuit Breaker TRIPPED] Downstream service unresponsive. Isolating traffic layer.');
        }
    }
}

export const mapsCircuitBreaker = new CircuitBreaker();

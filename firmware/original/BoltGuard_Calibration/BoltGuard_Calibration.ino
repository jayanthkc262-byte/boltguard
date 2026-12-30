const int FSR_PIN = A0;
const int VIBRATION_PIN = 2;

const unsigned long TEST_TIME = 5000;
const unsigned long COOLDOWN = 100;

void setup() {
  Serial.begin(9600);
  pinMode(VIBRATION_PIN, INPUT);

  Serial.println("================================");
  Serial.println("     BOLTG UARD AI");
  Serial.println("     JOINT CALIBRATION");
  Serial.println("================================");
}

void loop() {
  unsigned long startTime = millis();
  unsigned long lastEventTime = 0;

  long pressureTotal = 0;
  int samples = 0;
  int vibrationEvents = 0;

  int previousState = digitalRead(VIBRATION_PIN);

  while (millis() - startTime < TEST_TIME) {

    int pressure = analogRead(FSR_PIN);
    int vibration = digitalRead(VIBRATION_PIN);

    pressureTotal += pressure;
    samples++;

    if (vibration != previousState) {
      unsigned long now = millis();

      if (now - lastEventTime >= COOLDOWN) {
        vibrationEvents++;
        lastEventTime = now;
      }

      previousState = vibration;
    }

    delay(10);
  }

  int averagePressure = pressureTotal / samples;

  Serial.println("----------------------------");

  Serial.print("Average Pressure: ");
  Serial.println(averagePressure);

  Serial.print("Vibration Events: ");
  Serial.println(vibrationEvents);

  Serial.print("Samples: ");
  Serial.println(samples);

  Serial.println("----------------------------");
  Serial.println("Next test in 2 seconds");

  delay(2000);
}

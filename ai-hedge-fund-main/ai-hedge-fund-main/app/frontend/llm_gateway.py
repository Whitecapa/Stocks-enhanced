import os
import subprocess
import time
from dotenv import load_dotenv

def run_immortal_gateway():
    load_dotenv()
    
    # Configurar llaves de entorno
    gemini_keys_str = os.getenv('VITE_GEMINI_KEYS', '')
    gemini_keys = [k.strip() for k in gemini_keys_str.split(',') if k.strip()]
    
    for i, key in enumerate(gemini_keys):
        os.environ[f'GEMINI_KEY_{i+1}'] = key

    print("🛡️ PREDISTOX GUARDIAN: Iniciando Gateway en modo persistente...")
    
    while True:
        try:
            print("🚀 Lanzando instancia de LiteLLM...")
            # Lanzamos el proceso y esperamos a que termine (si falla, el bucle lo reinicia)
            subprocess.run([
                "litellm", 
                "--config", "litellm_config.yaml", 
                "--port", "4000",
                "--num_workers", "8" # Más hilos para mayor concurrencia
            ], check=True)
        except Exception as e:
            print(f"⚠️ Alerta: El servidor se detuvo por: {e}")
            print("🔄 Reiniciando automáticamente en 1 segundo...")
            time.sleep(1)

if __name__ == "__main__":
    run_immortal_gateway()

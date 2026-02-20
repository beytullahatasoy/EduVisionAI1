#!/usr/bin/env python3
"""
EduVisionAI Backend Services Starter
Windows için optimize edilmiş versiyon - Tüm servisleri otomatik başlatır
"""

import subprocess
import time
import os
import sys
import signal
import threading
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:
    print("⚠️  python-dotenv not installed. Environment variables from .env files won't be loaded.")
    load_dotenv = lambda *args, **kwargs: None

# Load environment variables globally before starting services
# Load env.local first (higher priority if we were using override=True, but usually specific files are loaded explicitly)
# Here we just load both.
base_dir = Path(__file__).parent
load_dotenv(base_dir / "env.local")
load_dotenv(base_dir / ".env")

class ServiceManager:
    def __init__(self):
        self.processes = []
        self.running = True

    def start_service(self, service_name, port, directory):
        """Bir servisi başlat"""
        print(f"🚀 Starting {service_name} on port {port}...")
        
        # Windows için python komutu
        python_cmd = "python"


        
        # Servis dizini
        service_dir = os.path.join(os.path.dirname(__file__), directory)
        
        if not os.path.exists(service_dir):
            print(f"❌ Directory not found: {service_dir}")
            return None
        
        # main.py dosyasının varlığını kontrol et
        main_file = os.path.join(service_dir, "main.py")
        if not os.path.exists(main_file):
            print(f"❌ main.py not found in {service_dir}")
            return None
        
        # Subprocess olarak başlat
        try:
            process = subprocess.Popen(
                [python_cmd, "main.py"],
                cwd=service_dir,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                bufsize=1,
                universal_newlines=True,
                creationflags=subprocess.CREATE_NEW_CONSOLE if os.name == 'nt' else 0
            )
            
            # Kısa bir süre bekle ve process'in çalışıp çalışmadığını kontrol et
            time.sleep(1)
            if process.poll() is not None:
                # Process ölmüş, hata mesajını al
                stdout, stderr = process.communicate()
                print(f"❌ {service_name} failed to start:")
                print(f"   STDOUT: {stdout}")
                print(f"   STDERR: {stderr}")
                return None
            
            # Log thread'i başlat
            log_thread = threading.Thread(
                target=self.log_output, 
                args=(process, service_name),
                daemon=True
            )
            log_thread.start()
            
            print(f"✅ {service_name} started successfully on port {port}")
            return process
            
        except Exception as e:
            print(f"❌ Failed to start {service_name}: {e}")
            return None

    def log_output(self, process, service_name):
        """Servis loglarını göster"""
        try:
            while True:
                line = process.stdout.readline()
                if not line:
                    break
                if line.strip():
                    print(f"[{service_name}] {line.strip()}")
        except:
            pass

    def start_all_services(self):
        """Tüm servisleri başlat"""
        print("🎯 EduVisionAI Backend Services Starting...")
        print("=" * 60)
        
        # Servis bilgileri
        services = [
            ("User-Service", 8001, "user-service"),
            ("Lesson-Service", 8002, "lesson-service"),
            ("Scoring-Service", 8003, "summarizer-service"),
            ("Animal-Service", 8004, "animal-service"),
            ("Media-Service", 8010, "media-service"),
            ("ModelArts-Proxy", 8011, "modelarts-proxy"),
        ]
        
        # Servisleri başlat
        for service_name, port, directory in services:
            process = self.start_service(service_name, port, directory)
            if process:
                self.processes.append((service_name, process, port))
                time.sleep(3)  # Servislerin başlaması için daha uzun bekle
                
                # Servisin gerçekten çalıştığını kontrol et
                try:
                    import requests
                    health_url = f"http://localhost:{port}/health"
                    response = requests.get(health_url, timeout=5)
                    if response.status_code == 200:
                        print(f"✅ {service_name} health check passed")
                    else:
                        print(f"⚠️  {service_name} health check failed: {response.status_code}")
                except Exception as e:
                    print(f"⚠️  {service_name} health check error: {e}")
            else:
                print(f"❌ Failed to start {service_name}, continuing with other services...")
        
        if not self.processes:
            print("❌ No services could be started!")
            return
        
        print("\n✅ All services started!")
        print("=" * 60)
        self.show_service_info()
        
        # Ana loop
        try:
            while self.running:
                time.sleep(1)
                # Ölen process'leri kontrol et
                for i, (name, process, port) in enumerate(self.processes):
                    if process.poll() is not None:
                        print(f"⚠️  {name} stopped unexpectedly!")
                        
        except KeyboardInterrupt:
            print("\n🛑 Stopping all services...")
            self.stop_all_services()

    def stop_all_services(self):
        """Tüm servisleri durdur"""
        self.running = False
        for service_name, process, port in self.processes:
            print(f"   Stopping {service_name}...")
            try:
                process.terminate()
                process.wait(timeout=5)
            except:
                try:
                    process.kill()
                except:
                    pass
        
        print("✅ All services stopped.")
        self.processes.clear()

    def show_service_info(self):
        """Servis bilgilerini göster"""
        print("📍 Service URLs:")
        print("   • User Service: http://localhost:8001") 
        print("   • Lesson Service: http://localhost:8002")
        print("   • Scoring Service: http://localhost:8003")
        print("   • Animal Service: http://localhost:8004")
        print("   • Media Service: http://localhost:8010")
        print("   • ModelArts Proxy: http://localhost:8011")
        print("\n📚 API Documentation:")
        print("   • User Service: http://localhost:8001/docs")
        print("   • Lesson Service: http://localhost:8002/docs")
        print("   • Scoring Service: http://localhost:8003/docs")
        print("   • Animal Service: http://localhost:8004/docs")
        print("   • Media Service: http://localhost:8010/docs")
        print("   • ModelArts Proxy: http://localhost:8011/docs")
        print("\n🧪 API Test: python test_full_api.py")
        print("\n⚡ Press Ctrl+C to stop all services")
        print("=" * 60)

def main():
    """Ana fonksiyon"""
    manager = ServiceManager()
    
    # Signal handler
    def signal_handler(sig, frame):
        print("\n🛑 Received stop signal...")
        manager.stop_all_services()
        sys.exit(0)
    
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    try:
        manager.start_all_services()
    except Exception as e:
        print(f"❌ Error: {e}")
        manager.stop_all_services()

if __name__ == "__main__":
    main()

import { Button } from "@/components/ui/button";
import { MessageCircle, Phone, Wrench, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import heroImage from "@/assets/hero-bengkel.webp";
import { buildWhatsAppUrl, handleWhatsAppNavigation } from "@/lib/whatsapp";

const WHATSAPP_NUMBER = "628973700800";
const PHONE_NUMBER = "+628973700800";

const Hero = () => {
  const { user } = useAuth();

  const whatsappUrl = buildWhatsAppUrl({
    phone: WHATSAPP_NUMBER,
    text: "Halo, saya ingin booking servis mobil",
  });

  return (
    <section className={`relative flex items-center overflow-hidden ${user ? "min-h-[120px] md:min-h-[280px]" : "min-h-[420px] md:min-h-[600px]"}`}>
      <img
        src={heroImage}
        alt="Bengkel Bengkel Mobil Stroban"
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover z-0"
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-r from-[#1a2332]/95 to-[#2c3e50]/80" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top_right,hsl(210_50%_40%/0.3)_0%,transparent_60%)]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-2xl text-white">
          <h1 className={`font-bold leading-tight ${user ? "text-xl sm:text-2xl md:text-4xl mb-1 md:mb-3" : "text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-3 md:mb-4"}`}>
            Servis Mobil Cepat Tanpa Antri
          </h1>
          <p className={`text-white/90 ${user ? "text-xs sm:text-sm md:text-lg" : "text-base sm:text-lg md:text-xl mb-3 md:mb-4"}`}>
            Selesai &lt; 1 Jam • Teknisi Profesional • Harga Transparan
          </p>

          {user ? (
            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <Button size="lg" asChild className="w-full sm:w-auto h-12 font-bold">
                <Link to="/booking">
                  <Wrench className="mr-2 h-5 w-5" />
                  Pesan Servis Sekarang
                </Link>
              </Button>
              <Button size="lg" asChild variant="outline" className="w-full sm:w-auto h-12 font-bold border-primary-foreground/60 bg-background/10 text-primary-foreground hover:bg-background/20 hover:text-primary-foreground">
                <Link to="/katalog">
                  <Search className="mr-2 h-5 w-5" />
                  Lihat Katalog
                </Link>
              </Button>
            </div>
          ) : (
            <>


              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  size="lg"
                  asChild
                  className="bg-[#25D366] hover:bg-[#20bd5a] text-white text-base sm:text-lg font-bold shadow-lg w-full sm:w-auto h-12"
                >
                  <a href={whatsappUrl} onClick={(event) => handleWhatsAppNavigation(event, whatsappUrl)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="mr-2 h-5 w-5" />
                    WhatsApp Sekarang
                  </a>
                </Button>
                <Button
                  size="lg"
                  asChild
                  variant="outline"
                  className="border-white/70 text-white hover:bg-white hover:text-primary text-base sm:text-lg font-bold w-full sm:w-auto h-12"
                >
                  <a href={`tel:${PHONE_NUMBER}`}>
                    <Phone className="mr-2 h-5 w-5" />
                    Telepon
                  </a>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Hero;

import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PublicFeedbackForm from "@/components/feedback/PublicFeedbackForm";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const Feedback = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar redHeader headerActions={
        <Button variant="ghost" size="icon" onClick={() => navigate("/profile")}
          aria-label="Kembali ke akun" title="Kembali ke akun"
          className="h-11 w-11 shrink-0 rounded-lg text-foreground [&_svg]:size-5">
          <ArrowLeft />
        </Button>
      } />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-3xl w-full">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">Kirim Masukan / Lapor Bug</h1>
          <p className="text-sm text-muted-foreground">
            Bantu kami menjadi lebih baik. Laporkan kendala, beri saran, atau permintaan revisi.
          </p>
        </div>
        <PublicFeedbackForm />
      </main>
      <Footer />
    </div>
  );
};

export default Feedback;
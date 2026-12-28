"""Amostras exclusivamente sintéticas de permissões Standard Handler.
Requer reportlab e pypdf para regenerar. Nenhuma dependência nova em execução.
PDF 32000-1 §7.6.3.2 Tabela 22: bit 5 = extração; bit 10 separado a partir de R3.
"""
from pathlib import Path
import io
import json
import base64
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from PIL import Image
from pypdf import PdfWriter
from pypdf.generic import NameObject, NumberObject

src = io.BytesIO()
c = canvas.Canvas(src, pagesize=(300, 400))
c.drawString(30, 350, "CONTEUDO FICTICIO DE TESTE")
c.showPage()
c.save()
ALL = 0xFFFFFFFC
cases = {}

def create(name, algorithm, flags, *, replace=False, p=None, source=None):
    writer = PdfWriter(clone_from=io.BytesIO(src.getvalue() if source is None else source))
    # Senha fictícia só para criar as amostras, nunca usada para tentar abrir.
    writer.encrypt("", owner_password="fixture-owner-only-not-used",
                   permissions_flag=flags, algorithm=algorithm)
    if replace:
        if p is None:
            del writer._encrypt_entry[NameObject("/P")]
        else:
            writer._encrypt_entry[NameObject("/P")] = NumberObject(p)
    out = io.BytesIO()
    writer.write(out)
    cases[name] = base64.b64encode(out.getvalue()).decode("ascii")

for algo, name in [("RC4-40", "rc4_40"), ("RC4-128", "rc4_128"), ("AES-128", "aes128")]:
    create(name + "_permitido", algo, ALL)
    create(name + "_proibido", algo, ALL & ~0x10)
create("acessibilidade_apenas", "RC4-128", ALL & ~0x10)
create("proibido_sem_acessibilidade", "RC4-128", ALL & ~0x210)
create("copia_sem_acessibilidade", "RC4-128", ALL & ~0x200)
create("negativo", "RC4-128", ALL, replace=True, p=-4)  # mesma palavra binária
create("flags_invalidas", "RC4-128", 16)
create("sem_p", "RC4-128", ALL, replace=True, p=None)
create("p_fora_limite", "RC4-128", ALL, replace=True, p=4294967296)
# Imagem inventada e pintada na página, sem texto embutido.
scan = io.BytesIO()
cc = canvas.Canvas(scan, pagesize=(300, 400))
cc.drawImage(ImageReader(Image.new("RGB", (250, 200), "white")), 25, 100, 250, 200)
cc.showPage()
cc.save()
create("imagem_permitida", "AES-128", ALL, source=scan.getvalue())
create("imagem_proibida", "AES-128", ALL & ~0x10, source=scan.getvalue())
Path(__file__).with_name("permissoes.json").write_text(json.dumps(cases, indent=2) + "\n")

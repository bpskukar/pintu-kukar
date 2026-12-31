/* PINTU Kukar: penulis .xlsx kecil tanpa pustaka luar (ZIP tanpa kompresi).
   PintuXlsx.unduh("nama.xlsx", [{ nama, kolom: [[judul, lebar]], baris: [[...]], tautan: indeks kolom berisi URL }]) */
(function () {
  "use strict";
  var TABEL = null;
  function crc(b) {
    var i, j, c;
    if (!TABEL) { TABEL = []; for (i = 0; i < 256; i++) { c = i; for (j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TABEL[i] = c >>> 0; } }
    c = 0xFFFFFFFF;
    for (i = 0; i < b.length; i++) c = TABEL[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function x(s) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function kol(i) { var s = ""; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = Math.floor((i - 1) / 26); } return s; }
  function zip(isi) {
    var enc = new TextEncoder(), bag = [], pusat = [], posisi = 0, d = new Date();
    var jam = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, tgl = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    isi.forEach(function (f) {
      var n = enc.encode(f[0]), b = enc.encode(f[1]), c = crc(b), h = new DataView(new ArrayBuffer(30)), p = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, jam, true); h.setUint16(12, tgl, true);
      h.setUint32(14, c, true); h.setUint32(18, b.length, true); h.setUint32(22, b.length, true); h.setUint16(26, n.length, true);
      p.setUint32(0, 0x02014b50, true); p.setUint16(4, 20, true); p.setUint16(6, 20, true); p.setUint16(8, 0x0800, true); p.setUint16(12, jam, true); p.setUint16(14, tgl, true);
      p.setUint32(16, c, true); p.setUint32(20, b.length, true); p.setUint32(24, b.length, true); p.setUint16(28, n.length, true); p.setUint32(42, posisi, true);
      bag.push(new Uint8Array(h.buffer), n, b); pusat.push(new Uint8Array(p.buffer), n); posisi += 30 + n.length + b.length;
    });
    var ukuran = pusat.reduce(function (a, b) { return a + b.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, isi.length, true); e.setUint16(10, isi.length, true); e.setUint32(12, ukuran, true); e.setUint32(16, posisi, true);
    return new Blob(bag.concat(pusat, [new Uint8Array(e.buffer)]), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function buat(lembar) {
    var KEP = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/", isi = [];
    var nama = lembar.map(function (l) { return x(String(l.nama).replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31)); });
    isi.push(["[Content_Types].xml", KEP + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      lembar.map(function (l, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>"]);
    isi.push(["_rels/.rels", KEP + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
    isi.push(["xl/workbook.xml", KEP + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheets>' +
      nama.map(function (n, i) { return '<sheet name="' + n + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets></workbook>"]);
    isi.push(["xl/_rels/workbook.xml.rels", KEP + '<Relationships xmlns="' + NS + 'package/2006/relationships">' +
      lembar.map(function (l, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (lembar.length + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
    /* gaya: 0 biasa, 1 kepala, 2 teks terlipat, 3 tautan */
    isi.push(["xl/styles.xml", KEP + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF1C5AA3"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F3B6E"/></patternFill></fill></fills><borders count="2"><border/><border><bottom style="thin"><color rgb="FFDCE3EC"/></bottom></border></borders>' +
      '<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="2" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs></styleSheet>']);
    lembar.forEach(function (l, n) {
      var akhir = kol(l.kolom.length - 1) + (l.baris.length + 1), url = [];
      var sel = function (v, r, c, g) {
        var ref = kol(c) + r;
        if (typeof v === "number") return '<c r="' + ref + '" s="' + g + '"><v>' + v + "</v></c>";
        if (v == null || v === "") return '<c r="' + ref + '" s="' + g + '"/>';
        return '<c r="' + ref + '" s="' + g + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + "</t></is></c>";
      };
      var baris = '<row r="1" ht="24" customHeight="1">' + l.kolom.map(function (k, c) { return sel(k[0], 1, c, 1); }).join("") + "</row>" +
        l.baris.map(function (b, i) {
          return '<row r="' + (i + 2) + '">' + b.map(function (v, c) {
            var t = l.tautan === c && /^https?:/.test(v || "");
            if (t) url.push([kol(c) + (i + 2), v]);
            return sel(v, i + 2, c, t ? 3 : 2);
          }).join("") + "</row>";
        }).join("");
      isi.push(["xl/worksheets/sheet" + (n + 1) + ".xml", KEP + '<worksheet xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"' + (n ? "" : ' tabSelected="1"') + '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
        l.kolom.map(function (k, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + (k[1] || 14) + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" + baris + '</sheetData><autoFilter ref="A1:' + akhir + '"/>' +
        (url.length ? "<hyperlinks>" + url.map(function (u, i) { return '<hyperlink ref="' + u[0] + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</hyperlinks>" : "") + '<pageSetup orientation="landscape" paperSize="9" fitToHeight="0"/></worksheet>']);
      if (url.length) isi.push(["xl/worksheets/_rels/sheet" + (n + 1) + ".xml.rels", KEP + '<Relationships xmlns="' + NS + 'package/2006/relationships">' +
        url.map(function (u, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/hyperlink" Target="' + x(u[1]) + '" TargetMode="External"/>'; }).join("") + "</Relationships>"]);
    });
    return zip(isi);
  }
  window.PintuXlsx = {
    buat: buat,
    unduh: function (namaBerkas, lembar) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(buat(lembar)); a.download = namaBerkas;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    }
  };
})();

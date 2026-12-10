-- Pandoc filtri: rasmlar matn kengligida, har bir 1-darajali sarlavha yangi sahifadan (DOCX).
local first = true
function Image(img)
  img.attributes.width = '100%'
  return img
end
function Header(h)
  if h.level == 1 and FORMAT:match('docx') then
    if first then first = false; return h end
    local br = pandoc.RawBlock('openxml', '<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
    return { br, h }
  end
end

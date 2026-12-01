# Knowledge base folder

Put the help guides here. Nicky reads them with her tools, and the matching
videos, images and article links are shown in the chat. Files whose names start
with `_` are ignored. Changes are picked up automatically, with no restart.

## JSON format (recommended)

```json
{
  "id": "add-student",
  "title": "Adding a new student",
  "pages": ["students"],
  "content": "Full help text. Plain text; paragraphs separated by blank lines.",
  "faqs": [
    { "q": "Can I import students from a spreadsheet?", "a": "Yes. Students, Import, then upload a CSV." }
  ],
  "media": [
    { "type": "video",   "title": "How to add a student", "url": "https://vimeo.com/123456789" },
    { "type": "image",   "title": "The Add student form", "url": "https://example.com/images/add-student.png" },
    { "type": "article", "title": "Full guide",            "url": "https://help.example.com/add-student" }
  ]
}
```

- `pages`: the CRM page ids this guide belongs to. They must match the ids the
  CRM sends from `NickyConfig.pages`, and they are used by `get_page_help`.
- `media`: only `https` links are used. Vimeo and YouTube videos play inside the
  chat. Other video links are shown as links.

## Markdown or text

`add-student.md`:

```
pages: students
# Adding a new student
Text of the guide...
[How to add a student](https://vimeo.com/123456789)
![The Add student form](https://example.com/images/add-student.png)
```

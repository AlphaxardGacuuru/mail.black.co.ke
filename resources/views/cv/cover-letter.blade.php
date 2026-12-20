{{-- A cover letter drawn by App\Services\Cv\CvRenderer, styled to match
     the CV it goes with. --}}
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <style>
        @page { margin: 22mm 22mm 20mm; }
        body { font-family: "DejaVu Sans", sans-serif; font-size: 10.5pt; line-height: 1.5; color: #1f2933; }
        h1 { font-size: 18pt; margin: 0; color: #111827; }
        .contact { font-size: 9pt; color: #4b5563; margin: 2pt 0 18pt; padding-bottom: 6pt; border-bottom: 1pt solid #9ca3af; }
        p { margin: 0 0 9pt; }
    </style>
</head>
<body>
    <h1>{{ $name }}</h1>
    @if ($contact)
        <div class="contact">{{ implode('  |  ', $contact) }}</div>
    @endif

    @foreach ($paragraphs as $paragraph)
        <p>{!! nl2br(e($paragraph)) !!}</p>
    @endforeach
</body>
</html>

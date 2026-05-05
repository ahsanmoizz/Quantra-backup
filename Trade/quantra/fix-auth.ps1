$base = "D:\Trade\Trade\quantra\app\api"

# Get all route.ts files using -LiteralPath to handle brackets in path
$files = Get-ChildItem -LiteralPath $base -Recurse -Filter "route.ts"

foreach ($f in $files) {
    Write-Output "Processing: $($f.FullName)"

    # Read content line by line since -Raw not available
    $lines = Get-Content -LiteralPath $f.FullName
    $content = $lines -join "`r`n"

    $original = $content

    # Remove import { getServerSession } from "next-auth"; (double quotes)
    $content = $content -replace 'import \{ getServerSession \} from "next-auth";\r?\n', ''

    # Remove import { getServerSession } from 'next-auth'; (single quotes)
    $content = $content -replace "import \{ getServerSession \} from 'next-auth';\r?\n", ''

    # Change import { authOptions } from "@/lib/auth-options"; to import { auth } from "@/lib/auth-options";
    $content = $content -replace 'import \{ authOptions \} from "@\/lib\/auth-options"', 'import { auth } from "@/lib/auth-options"'

    # Change import { authOptions } from '@/lib/auth'; to import { auth } from "@/lib/auth-options";
    $content = $content -replace "import \{ authOptions \} from '@/lib/auth'", 'import { auth } from "@/lib/auth-options"'

    # Change import { authOptions } from '@/lib/auth-options'; (single quotes)
    $content = $content -replace "import \{ authOptions \} from '@/lib/auth-options'", 'import { auth } from "@/lib/auth-options"'

    # Replace getServerSession(authOptions) with auth()
    $content = $content -replace 'getServerSession\(authOptions\)', 'auth()'

    # Remove triple blank lines
    $content = $content -replace '\r?\n\r?\n\r?\n', "`r`n`r`n"

    if ($content -ne $original) {
        # Write back using Set-Content with -LiteralPath
        $content | Set-Content -LiteralPath $f.FullName
        Write-Output "  -> Changed"
    } else {
        Write-Output "  -> No changes"
    }
}

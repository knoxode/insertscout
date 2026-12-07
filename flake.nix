{
  description = "A flake defining locaT-DNA dependencies";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    systems.url = "github:nix-systems/default";
    flake-utils = {
      url = "github:numtide/flake-utils";
      inputs.systems.follows = "systems";
    };
  };

  outputs = {
    nixpkgs,
    flake-utils,
    ...
  }:
    flake-utils.lib.eachDefaultSystem (
      system: let
        pkgs = nixpkgs.legacyPackages.${system};

        # gff3sort is a small Perl script and is not packaged in nixpkgs.
        # The upstream repository vendors the Sort::Naturally and
        # Sort::Topological modules it needs under ./Sort.
        gff3sort = pkgs.stdenv.mkDerivation {
          pname = "gff3sort";
          version = "unstable-2020-06-27";

          src = pkgs.fetchFromGitHub {
            owner = "tao-bioinfo";
            repo = "gff3sort";
            rev = "dd881e1dbc643eb85043a13adf67b9ebd4c21ffe";
            hash = "sha256-qMD+9Bssgt/tBEiWUgadY/tZXZh4uF16yN37aIFxXuE=";
          };

          nativeBuildInputs = [pkgs.makeWrapper];

          installPhase = ''
            runHook preInstall

            mkdir -p $out/bin $out/share/gff3sort
            cp gff3sort.pl $out/share/gff3sort/
            cp -r Sort $out/share/gff3sort/

            makeWrapper ${pkgs.perl}/bin/perl $out/bin/gff3sort \
              --add-flags "$out/share/gff3sort/gff3sort.pl"

            runHook postInstall
          '';

          meta = with pkgs.lib; {
            description = "Sort GFF3 files for tabix indexing";
            homepage = "https://github.com/tao-bioinfo/gff3sort";
            license = licenses.gpl3Only;
            platforms = platforms.unix;
            mainProgram = "gff3sort";
          };
        };

        # GenomeTools is also not in nixpkgs. Build without AnnotationSketch
        # (cairo=no) because the worker only needs the core `gt` tools, and
        # disable warnings-as-errors for newer compilers.
        genometools = pkgs.stdenv.mkDerivation {
          pname = "genometools";
          version = "1.6.6";

          src = pkgs.fetchFromGitHub {
            owner = "genometools";
            repo = "genometools";
            rev = "v1.6.6";
            hash = "sha256-EEbZnaYf8xVnKw7g2xCmPf48LUcQzvkx6L9yL5hDsLY=";
          };

          nativeBuildInputs = [
            pkgs.makeWrapper
            pkgs.perl
            pkgs.which
          ];

          makeFlags = [
            "cairo=no"
            "errorcheck=no"
            "prefix=${placeholder "out"}"
          ];

          enableParallelBuilding = true;

          meta = with pkgs.lib; {
            description = "Genome analysis system and `gt` command-line tools";
            homepage = "https://genometools.org/";
            license = licenses.isc;
            platforms = platforms.unix;
            mainProgram = "gt";
          };
        };
      in {
        packages = {
          inherit gff3sort genometools;
        };

        devShells.default = pkgs.mkShell {
          packages = with pkgs; [
            nodejs_24
            bun
            biome
            openssl
            postgresql_17
            redis
            samtools
            bamtools
            htslib
            minimap2
            genometools
            gff3sort
          ];

          shellHook = ''
            echo "InsertScout dev shell"
            echo "  Local services: ./scripts/dev-services.sh start"
            echo "  Bootstrap:      ./scripts/bootstrap-dev.sh"
          '';
        };
      }
    );
}

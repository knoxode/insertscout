import { analyzeAlignmentTopology } from "../generalHelpers/readClassification";
import { classifyPlasmidSegment } from "../generalHelpers/plasmidRelatedHelpers";
export function classifyReads(readMap, opts, plasmidStructure) {
    const results = [];
    for (const [readId, segments] of readMap.entries()) {
        const topology = analyzeAlignmentTopology(segments, opts);
        if (!topology)
            continue;
        const cleaned = topology.cleaned;
        let mapsToGenome = false;
        let mapsToCassette = false;
        let mapsToBackbone = false;
        for (const seg of cleaned) {
            if (seg.refName !== "TI_PLASMID") {
                mapsToGenome = true;
                continue;
            }
            const region = classifyPlasmidSegment(seg, plasmidStructure);
            if (region === "cassette")
                mapsToCassette = true;
            if (region === "backbone")
                mapsToBackbone = true;
        }
        let readClass;
        // --------------------------------------------------
        // Primary biological classification
        // --------------------------------------------------
        if (mapsToGenome && mapsToCassette) {
            readClass = "genome_cassette_junction";
        }
        else if (mapsToGenome && mapsToBackbone) {
            readClass = "genome_backbone_junction";
        }
        else if (mapsToCassette && !mapsToGenome && !mapsToBackbone) {
            readClass = "cassette_only";
        }
        else if (mapsToBackbone && !mapsToGenome && !mapsToCassette) {
            readClass = "backbone_only";
        }
        else if (!mapsToGenome && mapsToCassette && mapsToBackbone) {
            readClass = "cassette_backbone_internal";
        }
        else if (mapsToGenome && !mapsToCassette && !mapsToBackbone) {
            readClass = "genome_only";
        }
        else {
            readClass = "ambiguous";
        }
        // --------------------------------------------------
        // Structural override for complex cases
        // --------------------------------------------------
        const isStructurallyComplex = topology.hasReferenceSwitch || topology.segmentCount > 2;
        results.push({
            readId,
            class: readClass,
            alignments: cleaned,
            isStructurallyComplex
        });
    }
    return results;
}

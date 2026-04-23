# Adult Income dataset

The classic UCI Adult Income dataset — used as the reference demo for NyayaAI.

## Download

```bash
curl -L https://archive.ics.uci.edu/ml/machine-learning-databases/adult/adult.data -o adult.csv
```

Columns: `age, workclass, fnlwgt, education, education_num, marital_status, occupation, relationship, race, sex, capital_gain, capital_loss, hours_per_week, native_country, income`.

Target: `income` · Positive label: `>50K` · Protected attributes: `sex`, `race`, `native_country`.

## Upload

```bash
gsutil cp adult.csv gs://$GCS_BUCKET_UPLOADS/demo/adult.csv
pnpm demo:adult
```
